from .state import TravelState

def get_requested_services(state : TravelState) -> set[str]:
    return set(
        state["travel_intent"].get("requested_services") or []
    )


def route_after_validation(state : TravelState) -> str:
    if state.get("clarification_required"):
        return "clarification"

    services = get_requested_services(state)

    if "flight" in services:
        return "resolve_location"

    if "hotel" in services:
        return "hotel_agent"

    if "itinerary" in services:
        return "itinerary_agent"

    return "final_agent"


def route_after_location(state : TravelState) -> list[str]:
    if state.get("clarification_required"):
        return ["clarification"]

    services = get_requested_services(state)

    if (state.get("flight_results") or {}).get("status") == "FAILED":
        return ["hotel_agent"] if "hotel" in services else ["search_complete"]

    agents = []

    if "flight" in services:
        agents.append("flight_agent")

    if "hotel" in services:
        agents.append("hotel_agent")

    return agents

def route_after_search(state : TravelState) -> str:
    services = get_requested_services(state)

    if "itinerary" in services:
        return "itinerary_agent"

    return "final_agent"


    