import time

from graph import TravelState
from models import TravelIntent
from tools import tavily_search

from models.agent_types import HotelAgentResult

from services.agent_execution import (
    build_task_id,
    elapsed_ms,
    has_retryable_error,
    map_provider_status,
)
from services.telemetry import record_search_attempt

from langchain_core.messages import AIMessage


def build_hotel_query(intent: TravelIntent) -> str:
    parts = [f"Hotels in {intent.destination}"]
    guests = []

    for count, singular, plural in (
        (intent.adults, "adult", "adults"),
        (intent.children, "child", "children"),
        (intent.infants, "infant", "infants"),
    ):
        if count:
            guests.append(f"{count} {singular if count == 1 else plural}")

    if guests:
        parts.append("for " + ", ".join(guests))

    if intent.rooms:
        unit = "room" if intent.rooms == 1 else "rooms"
        parts.append(f"in {intent.rooms} {unit}")

    if intent.room_type:
        parts.append(f"room type: {intent.room_type}")

    if intent.departure_date:
        parts.append(f"from {intent.departure_date}")

    if intent.return_date:
        parts.append(f"until {intent.return_date}")

    if intent.travel_style:
        parts.append(f"{intent.travel_style.lower()} accommodation")

    if intent.hotel_budget is not None:
        scope = (
            "per person"
            if intent.hotel_budget_scope == "PER_PERSON"
            else "for the group"
        )
        parts.append(
            f"within {intent.hotel_budget} {intent.currency} {scope} for the stay"
        )

    return " ".join(" ".join(parts).split())


def hotel_agent(state: TravelState):
    intent = TravelIntent.model_validate(state["travel_intent"])

    result = execute_hotel_search(intent=intent, request_id=state["request_id"])
    attempts = state.get("hotel_attempts", 0) + 1
    record_search_attempt(state["request_id"], result, attempts)
    if attempts > 1:
        result.execution_time_ms += state["hotel_agent_result"]["execution_time_ms"]

    return {
        "hotel_agent_result" : result.model_dump(
            mode= "json"
        ),
        "hotel_results" : (
            result.data.model_dump(mode= "json")
            if result.data is not None
            else None
        ),
        "hotel_attempts" : attempts,
        "messages" : [
            AIMessage(
                content= f"Hotel search: {result.status}"
            )
        ]
    }


"""
    Tavily results should be informational
    until we integrate actual hotel inventory and pricing
"""



def execute_hotel_search(
    intent : TravelIntent,
    request_id : str
) -> HotelAgentResult:
    started = time.monotonic()

    agent_name = "hotel_agent"

    task_id = build_task_id(
        request_id,
        agent_name
    )

    hotel_search_query = build_hotel_query(intent)

    hotels_data = tavily_search(
        query= hotel_search_query
    )

    status = map_provider_status(
        hotels_data.status
    )

    if (
        hotels_data.results
        and (
            intent.requires_live_hotel_prices
        )
    ):
        status = "PARTIAL_SUCCESS"

    errors = [
        error.code
        for error in hotels_data.errors
    ]

    warnings = []

    if hotels_data.results:
        warnings.append(
            "Hotel prices and availability are unverified."
        )

    if hotels_data.status == "PARTIAL_SUCCESS":
        warnings.append(
            "Some hotel research records were invalid."
        )

    if hotels_data.status == "NO_RESULTS":
        warnings.append(
            "No matching hotel research records were found."
        )

    if status == "FAILED" and not errors:
        errors.append(
            "HOTEL_SEARCH_FAILED"
        )

    retryable = (
        status == "FAILED"
        and has_retryable_error(hotels_data.errors)
    )

    return HotelAgentResult(
        agent_name= agent_name,
        task_id= task_id,
        status= status,
        data= hotels_data,
        evidence_ids= [],
        warnings= warnings,
        errors= errors,
        execution_time_ms= elapsed_ms(started),
        retryable= retryable,
    )