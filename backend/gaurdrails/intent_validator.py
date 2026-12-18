from datetime import datetime
from zoneinfo import ZoneInfo

from graph import TravelState
from models import TravelIntent

def validate_travel_intent(state : TravelState) -> dict:
    intent = TravelIntent.model_validate(
        state["travel_intent"]
    )

    missing_fields = []

    has_coordinates = (
        state.get("latitude") is not None
        and state.get("longitude") is not None
    )

    if not intent.origin and not has_coordinates:
        missing_fields.append("origin")

    if not intent.destination:
        missing_fields.append("destination")

    if not intent.departure_date:
        missing_fields.append("departure_date")

    if (
        intent.trip_type == "ROUND_TRIP" 
        and not intent.return_date
    ):
        missing_fields.append("return_date")

    if not intent.trip_type and not intent.return_date:
        missing_fields.append("trip_type")

    if intent.adults is None:
        missing_fields.append("adults")

    if intent.total_budget is not None and not intent.currency:
        missing_fields.append("currency")

    today = datetime.now(
        ZoneInfo("Asia/Kolkata")
    ).date()

    if (
        intent.departure_date
        and intent.departure_date < today
    ):
        missing_fields.append("invalid_departure_date")

    if (
        intent.departure_date
        and intent.return_date
        and intent.return_date < intent.departure_date
    ):
        missing_fields.append("invalid_return_date")

    if (
        intent.trip_type == "ONE_WAY"
        and intent.return_date
    ):
        missing_fields.append("conflicting_trip_type")

    return {
        "missing_fields" : missing_fields,
        "clarification_required" : bool(missing_fields)
    }