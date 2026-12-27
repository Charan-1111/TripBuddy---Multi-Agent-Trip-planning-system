from pydantic import ValidationError

from models import FlightProviderResult, HotelSearchResult, ProviderResult
from models.evidence import FlightEvidence, HotelResearchEvidence, TravelEvidence


def build_travel_evidence(state: dict) -> TravelEvidence:
    """Source suffixes identify positions in the original, turn-local API results."""
    evidence = TravelEvidence()
    requested = state["travel_intent"].get("requested_services") or []
    if "flight" in requested and state.get("flight_results"):
        result = FlightProviderResult.model_validate(state["flight_results"])
        evidence.flight_status = result.status
        evidence.geocoding_failed = result.provider == "nominatim" and result.status == "FAILED"
        if result.status in ("SUCCESS", "PARTIAL_SUCCESS") and result.provider != "aviationstack":
            evidence.flight_status = "FAILED"
        elif result.status in ("SUCCESS", "PARTIAL_SUCCESS"):
            # This route-only adapter never establishes inventory, fares or travel dates.
            for index, flight in enumerate(result.results[:10], 1):
                try:
                    record = FlightEvidence(
                        source_id=f"{evidence.snapshot_id}:F{index}",
                        flight_number=flight.flight_number.upper(),
                        origin_iata=flight.departure.iata,
                        destination_iata=flight.arrival.iata,
                        operational_status=flight.status,
                        scheduled_departure=flight.departure.scheduled_time,
                        scheduled_arrival=flight.arrival.scheduled_time,
                    )
                except ValidationError:
                    evidence.flight_status = "PARTIAL_SUCCESS"
                    continue
                evidence.flights.append(record)
            if not evidence.flights:
                evidence.flight_status = "FAILED"

    if "hotel" in requested and state.get("hotel_results"):
        result = ProviderResult[HotelSearchResult].model_validate(state["hotel_results"])
        evidence.hotel_status = result.status
        if result.status in ("SUCCESS", "PARTIAL_SUCCESS"):
            if result.provider != "tavily" or not result.results:
                evidence.hotel_status = "FAILED"
            else:
                evidence.hotel_research = [
                    HotelResearchEvidence(source_id=f"{evidence.snapshot_id}:H{index}")
                    for index, _ in enumerate(result.results[:5], 1)
                ]
    return evidence


def current_evidence(state: dict) -> TravelEvidence:
    snapshot = state.get("travel_evidence")
    return TravelEvidence.model_validate(snapshot) if snapshot else TravelEvidence()
