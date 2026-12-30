"""Optional operator-supplied venue data. Never accept opening hours or coordinates from the LLM."""
import logging
import os
from datetime import date, timedelta
from functools import lru_cache
from pathlib import Path

from pydantic import Field, TypeAdapter, ValidationError, model_validator

from gaurdrails.visit_duration import check_visit_duration
from models.attraction import VisitGuidance
from models.travels import Clock, Label, ValidationIssue, time_to_minutes


class Venue(VisitGuidance):
    provider_place_id: Label | None = None
    destination: Label
    destination_aliases: list[str] = Field(default_factory=list)
    location: Label
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)
    hours: dict[date, list[tuple[Clock, Clock]]] = Field(default_factory=dict)
    transfers: dict[str, int] = Field(default_factory=dict)

    @model_validator(mode="after")
    def check_schedule(self):
        if any(start >= end for intervals in self.hours.values() for start, end in intervals):
            raise ValueError("Venue hours must be increasing local time intervals")
        if any(not 0 <= minutes <= 1440 for minutes in self.transfers.values()):
            raise ValueError("Invalid route duration")
        return self


@lru_cache(maxsize=1)
def load_venues(path: str) -> list[Venue]:
    return TypeAdapter(list[Venue]).validate_json(Path(path).read_bytes())


def destination_key(value: str) -> str:
    return " ".join(value.casefold().split())


def matches_destination(venue: Venue, destination: str) -> bool:
    return any(destination_key(value) == destination_key(destination)
               for value in [venue.destination, *venue.destination_aliases])


def configured_venues():
    path = os.getenv("TRIPBUDDY_VENUES_FILE")
    try:
        return load_venues(path) if path else []
    except (OSError, ValidationError):
        logging.getLogger(__name__).warning("Venue file unavailable or invalid. Schedule evidence unavailable.")
        return []


def same_destination(requested: str, generated: str) -> bool:
    if destination_key(requested) == destination_key(generated):
        return True
    venues = configured_venues()
    def canonical(name):
        return {destination_key(v.destination) for v in venues if matches_destination(v, name)}
    choices = canonical(requested)
    return len(choices) == 1 and choices == canonical(generated)


def resolve_visit(activity, destination, candidates, venues, snapshot_id):
    """Return the selected venue, its reference and any matching error."""
    name = destination_key(activity.location)
    if activity.attraction_id:
        selected = candidates.get(activity.attraction_id)
        if (
            not selected
            or activity.overnight
            or destination_key(selected[0].name) != name
        ):
            return None, None, "INVALID_ATTRACTION"
        return selected[1], activity.attraction_id, None

    if activity.overnight:
        return None, None, None

    matches = [
        (item, key)
        for key, (_, item) in candidates.items()
        if destination_key(item.location) == name
    ]
    if len(matches) == 1:
        venue, key = matches[0]
        return venue, key, None
    if matches:
        return None, None, "AMBIGUOUS_ATTRACTION"

    known = [
        (index, item)
        for index, item in enumerate(venues, 1)
        if destination_key(item.location) == name
    ]
    local = [
        (index, item) for index, item in known
        if matches_destination(item, destination)
    ]
    if known and not local:
        return None, None, "VENUE_DESTINATION"
    if len(local) == 1:
        index, venue = local[0]
        return venue, f"{snapshot_id}:V{index}" if snapshot_id else None, None
    return None, None, None


MATCH_ERRORS = {
    "INVALID_ATTRACTION": "Choose a supplied attraction ID with its exact location.",
    "VENUE_DESTINATION": "Choose a venue in the requested destination.",
    "AMBIGUOUS_ATTRACTION": "Specify the supplied ID for the intended venue.",
    "EXCLUDED_ATTRACTION": "Choose a location outside the places to avoid.",
}


def check_schedule(plan, intent, *, snapshot_id=None, candidates=None):
    candidates = candidates or {}
    excluded = {destination_key(name) for name in intent.places_to_avoid}
    venues = configured_venues()
    issues = []
    days = []
    for day in plan.days:
        local_date = intent.departure_date + timedelta(days=day.day - 1)
        output = day.model_dump()
        output["date"] = local_date
        for index, activity in enumerate(day.activities):
            field = f"days.{day.day - 1}.activities.{index}"
            record = output["activities"][index]
            venue, source_id, error = resolve_visit(
                activity, intent.destination, candidates, venues, snapshot_id
            )
            if destination_key(activity.location) in excluded:
                error = "EXCLUDED_ATTRACTION"
            if error:
                issues.append(
                    ValidationIssue(code=error, field=field, message=MATCH_ERRORS[error])
                )
                continue

            issue = check_visit_duration(
                activity, venue, intent.travel_pace, record, field
            )
            if issue:
                issues.append(issue)

            if venue is None:
                continue

            record.update(lat=venue.lat, lng=venue.lng)
            if source_id:
                record["source_ids"] = [source_id]
                record["attraction_id"] = source_id
                record["location"] = venue.location

            if local_date in venue.hours:
                record["hours_checked"] = True
                if not any(time_to_minutes(start) <= activity.start and activity.end <= time_to_minutes(end)
                           for start, end in venue.hours[local_date]):
                    issues.append(ValidationIssue(code="VENUE_CLOSED", field=field,
                                                  message="Move the visit inside opening hours or change venue."))
            if index + 1 < len(day.activities):
                target = day.activities[index + 1].location
                required = venue.transfers.get(target)
                if required is not None:
                    record["transfer_checked"] = True
                    if activity.transfer_minutes < required:
                        issues.append(ValidationIssue(code="ROUTE_TOO_SHORT", field=field,
                                                      message=f"Allow at least {required} minutes for this transfer."))
        days.append(output)
    return days, issues
