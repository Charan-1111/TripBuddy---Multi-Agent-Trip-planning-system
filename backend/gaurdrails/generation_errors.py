import json

import groq
import httpx
from pydantic import ValidationError

from models.travels import ValidationIssue

MESSAGES = {
    "activity_overlap": "Start each activity after the previous one ends.",
    "overnight_overlap": "Leave time after overnight arrival for the transfer.",
    "activity_order": "Use strictly increasing times.",
    "transfer_gap": "Allow the previous activity's full transfer buffer.",
    "day_overflow": "End activities and transfers by midnight.",
    "day_count": "Match duration_days to the number of days.",
    "day_sequence": "Number days consecutively from one.",
}
FIELDS = {
    "days", "activities", "time", "duration_minutes", "transfer_minutes",
    "estimated_cost", "estimated_total_cost", "title", "location", "name",
    "currency", "day", "duration_days", "destination", "recommendations",
    "category", "cost_scope", "attraction_id", "overnight", "departure", "arrival",
}


def schema_issues(error: ValidationError) -> list[ValidationIssue]:
    issues = []
    for item in error.errors(include_input=False, include_url=False)[:5]:
        parts = [str(key) for key in item["loc"] if isinstance(key, int) or key in FIELDS]
        index = item.get("ctx", {}).get("index")
        if isinstance(index, int):
            parts.extend(["activities", str(index)])
        kind = item["type"]
        message = MESSAGES.get(kind, "Correct this field according to the itinerary schema.")
        if parts and parts[-1] == "time":
            message = "Use a valid 24-hour HH:MM time."
        issues.append(ValidationIssue(code=kind.upper(), field=".".join(parts) or "itinerary", message=message))
    return issues


def generation_failure(exc: Exception) -> tuple[str, bool]:
    if isinstance(exc, json.JSONDecodeError):
        return "INVALID_OUTPUT", True
    if isinstance(exc, (groq.APIConnectionError, httpx.TransportError, TimeoutError)):
        return "TRANSPORT_ERROR", True
    if isinstance(exc, (groq.APIStatusError, httpx.HTTPStatusError)):
        status = exc.response.status_code
        if status in (401, 403):
            return "ACCESS_DENIED", False
        if status == 429:
            return "RATE_LIMITED", True
        if status == 400 and getattr(exc, "code", None) in {"tool_use_failed", "json_validate_failed"}:
            return "INVALID_OUTPUT", True
        return "PROVIDER_ERROR", status >= 500 or status == 408
    return "GENERATION_ERROR", False
