from langgraph.graph import StateGraph, START, END
from .state import TravelState

from .routing import (
    route_after_location,
    route_after_validation,
    route_after_search
)

from agents import (
    hotel_agent, 
    itinerary_agent, 
    final_agent,
    travel_intent_agent,
    clarification_agent,
    FlightAgent
    )

from gaurdrails import validate_travel_intent
from services import LocationResolver
from services.evidence_builder import build_travel_evidence

def search_complete(state : TravelState) -> dict:
    return {"travel_evidence": build_travel_evidence(state).model_dump(mode="json")}


def build_travel_agent(
        airports,
        http_client,
        checkpointer= None
):
    graph = StateGraph(TravelState)

    location_resolver = LocationResolver(airports= airports, http_client= http_client)
    flight_agent = FlightAgent(http_client= http_client)

    # Intent and validation nodes
    graph.add_node("travel_intent", travel_intent_agent)
    graph.add_node("validate_intent", validate_travel_intent)
    graph.add_node("clarification", clarification_agent)
    graph.add_node("resolve_location", location_resolver.resolve)

    # Agent nodes
    graph.add_node("flight_agent", flight_agent.flight_agent)
    graph.add_node("hotel_agent", hotel_agent)
    graph.add_node("itinerary_agent", itinerary_agent)
    graph.add_node("final_agent", final_agent)

    # Search synchronization node
    graph.add_node("search_complete", search_complete)

    # Entry point
    graph.add_edge(START, "travel_intent")
    graph.add_edge("travel_intent", "validate_intent")


    # Conditional routing after validation
    graph.add_conditional_edges(
        "validate_intent",
        route_after_validation,
        {
            "clarification" : "clarification",
            "resolve_location" : "resolve_location",
            "hotel_agent" : "hotel_agent",
            "itinerary_agent" : "itinerary_agent",
            "final_agent" : "final_agent"
        }
    )

    # Parallel search routing
    graph.add_conditional_edges(
        "resolve_location",
        route_after_location,
        {
            "clarification" : "clarification",
            "flight_agent" : "flight_agent",
            "search_complete": "search_complete",
            "hotel_agent" : "hotel_agent"
        }
    )

    # Collect completed searches
    graph.add_edge(
        "flight_agent",
        "search_complete"
    )

    graph.add_edge(
        "hotel_agent",
        "search_complete"
    )

    # Determining whether the itinerary is required
    graph.add_conditional_edges(
        "search_complete",
        route_after_search,
        {
            "itinerary_agent" : "itinerary_agent",
            "final_agent" : "final_agent"
        }
    )

    graph.add_edge(
        "itinerary_agent",
        "final_agent"
    )

    graph.add_edge("clarification", END)
    graph.add_edge("final_agent", END)

    return graph.compile(checkpointer= checkpointer)
