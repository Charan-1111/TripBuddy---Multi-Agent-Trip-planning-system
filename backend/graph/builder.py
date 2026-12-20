from langgraph.graph import StateGraph, START, END
from .state import TravelState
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


def route_after_validation(state : TravelState) -> str:
    if state.get("clarification_required"):
        return "clarify"

    return "continue"



def build_travel_agent(airports, http_client, checkpointer = None):
    graph = StateGraph(TravelState)

    location_resolver = LocationResolver(airports, http_client= http_client)
    flight_agent = FlightAgent(http_client= http_client)

    # Intent and validation
    graph.add_node("travel_intent", travel_intent_agent)
    graph.add_node("validate_intent", validate_travel_intent)
    graph.add_node("clarification", clarification_agent)
    graph.add_node("resolve_location", location_resolver.resolve)

    # Existing agents
    graph.add_node("flight_agent", flight_agent.flight_agent)
    graph.add_node("hotel_agent", hotel_agent)
    graph.add_node("itinerary_agent", itinerary_agent)
    graph.add_node("final_agent", final_agent)

    # Entrypoint

    graph.add_edge(START, "travel_intent")
    graph.add_edge("travel_intent", "validate_intent")

    # Validate user requirements
    graph.add_conditional_edges(
        "validate_intent",
        route_after_validation,
        {
            "clarify" : "clarification",
            "continue" : "resolve_location"
        }
    )

    # Validate airport resolution
    graph.add_conditional_edges(
        "resolve_location",
        route_after_validation,
        {
            "clarify" : "clarification",
            "continue" : "flight_agent"
        }
    )

    graph.add_edge("clarification", END)

    # Existing flow
    graph.add_edge("flight_agent", "hotel_agent")
    graph.add_edge("hotel_agent", "itinerary_agent")
    graph.add_edge("itinerary_agent", "final_agent")
    
    graph.add_edge("final_agent", END)

    return graph.compile(checkpointer= checkpointer)