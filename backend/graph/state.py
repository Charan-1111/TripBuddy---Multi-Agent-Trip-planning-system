import operator
from typing import TypedDict, Annotated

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

    # Airport resolution
    origin_iatas : list[str]
    destination_iata : str | None

    # Agent results
    flight_results : str
    hotel_results : str
    itinerary : dict | None

    # Observability
    llm_calls : int