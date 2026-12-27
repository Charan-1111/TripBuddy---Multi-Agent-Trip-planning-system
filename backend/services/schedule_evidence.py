"""Optional operator-supplied venue data. Never accept opening hours or coordinates from the LLM."""
import logging
import os
from datetime import date, timedelta
from functools import lru_cache
from pathlib import Path

from pydantic import BaseModel, Field, TypeAdapter, ValidationError, model_validator

from models.travels import Clock, ValidationIssue, time_to_minutes


class Venue(BaseModel):
    destination: str
    destination_aliases: list[str] = Field(default_factory=list)
    location: str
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


def check_schedule(plan, intent, *, snapshot_id=None):
    venues = configured_venues()
    issues = []
    days = []
    for day in plan.days:
        local_date = intent.departure_date + timedelta(days=day.day - 1)
        output = day.model_dump()
        output["date"] = local_date
        for index, activity in enumerate(day.activities):
            field = f"days.{day.day - 1}.activities.{index}"
            if activity.overnight:
                continue

            matches = [
                venue for venue in venues
                if venue.location.casefold() == activity.location.casefold()
            ]
            if not matches:
                continue
            local = [v for v in matches if matches_destination(v, intent.destination)]
            if not local:
                issues.append(ValidationIssue(code="VENUE_DESTINATION", field=field,
                                              message="Choose a venue in the requested destination."))
                continue
            if len(local) != 1:
                continue
            venue = local[0]
            record = output["activities"][index]
            record.update(lat=venue.lat, lng=venue.lng)
            if snapshot_id:
                record["source_ids"] = [f"{snapshot_id}:V{venues.index(venue) + 1}"]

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
