import re

from pydantic import ValidationError

from models import FlightProviderResult, HotelSearchResult, ProviderResult
from models.evidence import FlightEvidence, HotelResearchEvidence, TravelEvidence
from models.flight import FlightCapabilities
from services.offer_policy import current_offer, fingerprint
from services.telemetry import metric
from models.agent_types import HotelAgentResult, FlightAgentResult

def normalize_searches(state: dict) -> dict:
    """Keep the public provider lists and turn-local source indices aligned."""
    intent = state["travel_intent"]
    evidence = TravelEvidence(
        request_id=state.get("request_id"), request_fingerprint=fingerprint(intent)
    )
    requested = intent.get("requested_services") or []
    output = {"flight_results": None, "hotel_results": None}
    for service, schema, provider in (
        ("flight", FlightProviderResult, "aviationstack"),
        ("hotel", ProviderResult[HotelSearchResult], "tavily"),
    ):
        if service not in requested:
            continue
        key = f"{service}_results"
        try:
            result = schema.model_validate(state.get(key))
        except ValidationError:
            metric("provider_evidence_rejected_total", provider=provider, reason="schema")
            setattr(evidence, f"{service}_status", "FAILED")
            continue
        geo = service == "flight" and result.provider == "nominatim" and result.status == "FAILED"
        if result.provider != provider and not geo:
            metric("provider_evidence_rejected_total", provider=provider, reason="source")
            setattr(evidence, f"{service}_status", "FAILED")
            continue

        for error in result.errors:
            if not re.fullmatch(r"[A-Z_]{1,48}", error.code):
                error.code = "PROVIDER_ERROR"
            error.message = "Some provider data could not be retrieved or validated."
            error.source = None
        if result.status in ("FAILED", "NO_RESULTS"):
            result.results = []
        elif not result.results:
            result.status = "NO_RESULTS"

        if service == "flight":
            result.capabilities = FlightCapabilities()
            evidence.geocoding_failed = geo
            valid = []
            for flight in result.results[:10]:
                if (
                    state.get("origin_iatas") and flight.departure.iata not in state["origin_iatas"]
                    or state.get("destination_iata") and flight.arrival.iata != state["destination_iata"]
                ):
                    continue
                try:
                    record = FlightEvidence(
                        source_id=f"{evidence.snapshot_id}:F{len(valid) + 1}",
                        flight_number=flight.flight_number.upper(),
                        origin_iata=flight.departure.iata,
                        destination_iata=flight.arrival.iata,
                        operational_status=flight.status,
                        scheduled_departure=flight.departure.scheduled_time,
                        scheduled_arrival=flight.arrival.scheduled_time,
                    )
                except ValidationError:
                    continue
                evidence.flights.append(record)
                valid.append(flight)
            if len(valid) < len(result.results[:10]):
                metric("provider_evidence_rejected_total", provider=provider, reason="invalid_flight")
                result.status = "PARTIAL_SUCCESS" if valid else "FAILED"
            result.results = valid
            evidence.flight_status = result.status
        else:
            result.results = result.results[:5]
            evidence.hotel_status = result.status
            evidence.hotel_research = [
                HotelResearchEvidence(source_id=f"{evidence.snapshot_id}:H{index}")
                for index, _ in enumerate(result.results, 1)
            ]
        output[key] = result.model_dump(mode="json")

    raw_agent_result = state.get("hotel_agent_result")

    if "hotel" in requested and raw_agent_result is not None:
        hotel_result = HotelAgentResult.model_validate(
            raw_agent_result
        )

        evidence_ids = [
            record.source_id
            for record in evidence.hotel_research
        ]

        normalized_data = output.get("hotel_results")

        if normalized_data is not None:
            updated_result = HotelAgentResult.model_validate({
                **hotel_result.model_dump(mode= "json"),
                "data": normalized_data,
                "evidence_ids": evidence_ids
            })

            output["hotel_agent_result"] = (
                updated_result.model_dump(mode= "json")
            )
            
    output["travel_evidence"] = evidence.model_dump(mode="json")
    return output


def build_travel_evidence(state: dict) -> TravelEvidence:
    return TravelEvidence.model_validate(normalize_searches(state)["travel_evidence"])


def current_evidence(state: dict) -> TravelEvidence:
    snapshot = state.get("travel_evidence")
    if not snapshot:
        return TravelEvidence()
    evidence = TravelEvidence.model_validate(snapshot)
    intent = state["travel_intent"]
    if evidence.request_id != state.get("request_id") or (
        evidence.request_fingerprint and evidence.request_fingerprint != fingerprint(intent)
    ):
        return TravelEvidence()
    if state.get("request_id") and not evidence.request_fingerprint:
        return TravelEvidence()
    services = intent.get("requested_services") or []
    if "flight" not in services or evidence.flight_status not in {"SUCCESS", "PARTIAL_SUCCESS"}:
        evidence.flights = []
    if "hotel" not in services or evidence.hotel_status not in {"SUCCESS", "PARTIAL_SUCCESS"}:
        evidence.hotel_research = []
    evidence.selected_prices = tuple(
        price for price in evidence.selected_prices if current_offer(price, intent)
    )
    return evidence
