import operator
from typing import TypedDict, Annotated

from models import FlighStatus, HotelSearchResult

from langchain_core.messages import (
    AnyMessage
)

class TravelState(TypedDict):
    # Conversation
    messages : Annotated[list[AnyMessage], operator.add]

    user_query : str

    # User location
    latitude : float | None
    longitude : float | None

    # Extracted travel requirements
    travel_intent : dict

    # Validation and clarifiction
    missing_fields : list[str]
    clarification_required : bool
    clarification_message : str | None

    # Persist the displayed choices and explicit selections across turns.
    pending_location: dict | None
    confirmed_locations: dict[str, dict]

    # Airport resolution
    origin_iatas : list[str]
    destination_iata : str | None

    # Agent results
    flight_results : dict | None
    hotel_results : dict | None
    itinerary : dict | None

    # Standardized agent execution results
    hotel_agent_result : dict | None
    flight_agent_result : dict | None
    itinerary_agent_result : dict | None
    intent_agent_result : dict | None
    clarification_agent_result : dict | None
    final_agent_result : dict | None

    itinerary_attempts : int
    output_attempts : int
    hotel_attempts : int
    flight_attempts : int

    travel_evidence: dict | None
    itinerary_validation_errors: list[dict]
    response_validation_errors: list[str]

    public_thread_id: str
    request_id: str
    request_deadline: float
    itinerary_deadline: float | None
    itinerary_retry_at: float | None
    validated_answer: str | None
    final_draft: dict | None
    planning_status: str | None
    public_response: dict | None

    # Observability
    llm_calls : int