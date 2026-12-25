import os
from datetime import datetime
from zoneinfo import ZoneInfo

from models import TravelIntent

MAX_ITINERARY_DAYS = int(os.getenv("MAX_ITINERARY_DAYS", "30"))
if MAX_ITINERARY_DAYS < 1:
    raise ValueError("MAX_ITINERARY_DAYS must be positive")


def date_validator(intent: TravelIntent) -> list[str]:
    issues: list[str] = []
    services = set(intent.requested_services or [])
    departure = intent.departure_date
    end = intent.return_date

    if not departure:
        issues.append("departure_date")
    elif departure < datetime.now(ZoneInfo("Asia/Kolkata")).date():
        issues.append("invalid_departure_date")

    if not end:
        if services.intersection({"hotel", "itinerary"}) or (
            "flight" in services and intent.trip_type == "ROUND_TRIP"
        ):
            issues.append("return_date")
        return issues

    if "flight" in services and intent.trip_type == "ONE_WAY":
        issues.append("conflicting_trip_type")

    if not departure:
        return issues

    if end < departure:
        issues.append("invalid_return_date")
    elif "hotel" in services and end == departure:
        issues.append("invalid_hotel_dates")
    elif "itinerary" in services and (end - departure).days + 1 > MAX_ITINERARY_DAYS:
        issues.append("itinerary_duration_exceeded")

    return issues
