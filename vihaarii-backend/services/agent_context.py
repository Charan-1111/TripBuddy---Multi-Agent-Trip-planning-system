from graph import TravelState

from models.agent_types import (
    HotelAgentResult,
    FlightAgentResult,
    ItineraryAgentResult,
)

from models.evidence import TravelEvidence
from models.agent_result import AgentResult
from models.hotel import HotelSearchResult


def get_hotel_agent_result(
    state : TravelState
) -> HotelAgentResult | None:
    raw_result = state.get("hotel_agent_result")

    if raw_result is None:
        return None

    return HotelAgentResult.model_validate(
        raw_result
    )



def get_flight_agent_result(
    state : TravelState
) -> FlightAgentResult | None:
    raw_result = state.get("flight_agent_result")

    if raw_result is None:
        return None

    return FlightAgentResult.model_validate(
        raw_result
    )


def get_itinerary_agent_result(
    state : TravelState
) -> ItineraryAgentResult | None:
    raw_result = state.get("itinerary_agent_result")

    if raw_result is None:
        return None

    return ItineraryAgentResult.model_validate(
        raw_result
    )



def has_usable_data(
    result: AgentResult | None,
) -> bool:
    return (
        result is not None
        and result.status in (
            "SUCCESS",
            "PARTIAL_SUCCESS"
        )
        and result.data is not None
    )


def get_accepted_hotels(
    state : TravelState,
    evidence : TravelEvidence
) -> list[HotelSearchResult]:
    result = get_hotel_agent_result(state)

    if (
        result is None
        or not has_usable_data(result)
        or result.data is None
    ):
        return []

    if result.data.status not in {
        "SUCCESS",
        "PARTIAL_SUCCESS"
    }:
        return []

    if evidence.hotel_status not in {
        "SUCCESS",
        "PARTIAL_SUCCESS"
    }:
        return []

    if result.data.provider != "tavily":
        return []

    if result.task_id != f"{state['request_id']}.hotel_agent":
        return []

    accepted_ids = [
        record.source_id
        for record in evidence.hotel_research
    ]

    if not accepted_ids:
        return []

    if result.evidence_ids != accepted_ids:
        return []

    if len(result.data.results) != len(accepted_ids):
        return []

    return result.data.results


def build_hotel_context(
    state : TravelState,
    evidence: TravelEvidence
) -> dict:
    result = get_hotel_agent_result(state)

    if result is None:
        return {
            "execution_status" : "NOT_EXECUTED",
            "accepted_records" : 0
        }

    hotels = get_accepted_hotels(
        state,
        evidence
    )

    return {
        "execution_status" : result.status,
        "provider_status" : evidence.hotel_status,
        "accepted_records" : len(hotels),
        "pricing_verified" : False,
        "availability_verified" : False,
        "evidence_ids" : [
            record.source_id
            for record in evidence.hotel_research
        ] if hotels else []
    }



def build_flight_context(
    state : TravelState,
    evidence : TravelEvidence
) -> dict:
    result = get_flight_agent_result(state)


    if result is None:
        return {
            "execution_status" : "NOT_EXECUTED",
            "provider_status" : evidence.flight_status,
            "geocoding_failed" : evidence.geocoding_failed,
            "accepted_records" : 0
        }

    usable = (
        has_usable_data(result)
        and result.task_id == (
            f"{state['request_id']}.flight_agent"
        )
        and evidence.flight_status in {
            "SUCCESS",
            "PARTIAL_SUCCESS"
        }
    )

    return {
        "execution_status" : result.status,
        "provider_status" : evidence.flight_status,
        "accepted_records" : (
            len(evidence.flights)
            if usable else 0
        ),
        "capabilities" : (
            evidence.flight_capabilities.model_dump()
        ),
        "evidence_ids" : [
            record.source_id
            for record in evidence.flights
        ] if usable else []
    }


def build_agent_context(
    state : TravelState,
    evidence : TravelEvidence
) -> dict:
    requested = set(
        state["travel_intent"].get(
            "requested_services"
        ) or []
    )

    context = {}

    if "flight" in requested:
        context["flight"] = build_flight_context(state, evidence)

    if "hotel" in requested:
        context["hotel"] = build_hotel_context(state, evidence)

    return context