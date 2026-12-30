from graph import TravelState
from models import TravelIntent 

from .budget_validator import budget_validator
from .date_validator import date_validator


def validate_travel_intent(state : TravelState) -> dict:
    intent = TravelIntent.model_validate(
        state["travel_intent"]
    )

    services = set(intent.requested_services or [])
    missing_fields = []

    budget_issues = budget_validator(intent)
    if budget_issues:
        return {
            "missing_fields" : budget_issues,
            "clarification_required" : True
        }

    if not services:
        missing_fields.append("requested_services")

    if not intent.destination:
        missing_fields.append("destination")

    missing_fields.extend(date_validator(intent))

    if intent.adults is None:
        missing_fields.append("adults")


    # Flight Specific validations
    if "flight" in services:
        has_coordinates = (
            state.get("latitude") is not None
            and state.get("longitude") is not None
        )

        if not intent.origin and not has_coordinates:
            missing_fields.append("origin")

        if not intent.trip_type and not intent.return_date:
            missing_fields.append("trip_type")

    missing_fields = list(dict.fromkeys(missing_fields))

    return {
        "missing_fields" : missing_fields,
        "clarification_required" : bool(missing_fields)
    }
