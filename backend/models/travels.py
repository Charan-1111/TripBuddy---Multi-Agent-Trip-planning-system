from datetime import date as CalendarDate
from datetime import timedelta, timezone
from decimal import Decimal
from typing import Annotated, Literal, Self, TypeVar

from pydantic import (
    AwareDatetime,
    BaseModel,
    ConfigDict,
    Field,
    StringConstraints,
    model_validator,
)
from pydantic_core import PydanticCustomError

from .feasibility import ActivityVerification, FeasibilityAssessment
from .route import RouteEstimate

Label = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=150),
]
Cost = Annotated[Decimal, Field(ge=0, allow_inf_nan=False)]
Clock = Annotated[str, Field(pattern=r"^(?:[01][0-9]|2[0-3]):[0-5][0-9]$")]

T = TypeVar("T")
DailyActivities = Annotated[list[T], Field(min_length=1, max_length=12)]
ItineraryDays = Annotated[list[T], Field(min_length=1)]


def time_to_minutes(value: str) -> int:
    hours, minutes = map(int, value.split(":"))
    return hours * 60 + minutes


class OvernightTransport(BaseModel):
    model_config = ConfigDict(extra="forbid")

    departure: AwareDatetime
    arrival: AwareDatetime

    @model_validator(mode="after")
    def validate_crossing(self) -> Self:
        if any(t.second or t.microsecond for t in (self.departure, self.arrival)):
            raise ValueError("Use whole minutes for overnight transport.")

        if (self.arrival.date() - self.departure.date()).days != 1:
            raise ValueError("Overnight transport must arrive the next local day.")

        if self.elapsed <= timedelta(0):
            raise ValueError("Arrival must follow departure in absolute time.")

        return self

    @property
    def elapsed(self) -> timedelta:
        return (
            self.arrival.astimezone(timezone.utc)
            - self.departure.astimezone(timezone.utc)
        )


class Activity(BaseModel):
    model_config = ConfigDict(extra="forbid")

    time: Clock
    duration_minutes: int = Field(strict=True, ge=1, le=1440)
    transfer_minutes: int = Field(default=0, strict=True, ge=0, le=1440)

    name: Label
    location: Label
    category: Literal[
        "activity",
        "attraction",
        "museum",
        "historical_site",
        "park",
        "restaurant",
        "shopping",
        "amusement_park",
        "viewpoint",
        "rest",
        "free_time",
        "hotel_check_in",
        "hotel_check_out",
        "airport_transfer",
        "food",
        "local_transport",
        "overnight_transport",
    ] = "activity"
    attraction_id: Label | None = None
    overnight: OvernightTransport | None = None
    estimated_cost: Cost | None = None
    cost_scope: Literal["PER_PERSON", "PER_GROUP"] = "PER_GROUP"

    @model_validator(mode="after")
    def validate_transport(self) -> Self:
        if (self.category == "overnight_transport") != (self.overnight is not None):
            raise ValueError("Only overnight transport requires offset-aware timestamps.")

        if self.overnight:
            if self.time != self.overnight.departure.strftime("%H:%M"):
                raise ValueError("Start time must match local departure.")

            if self.overnight.elapsed != timedelta(minutes=self.duration_minutes):
                raise ValueError("Duration must match elapsed travel time.")

        return self

    @property
    def start(self) -> int:
        return time_to_minutes(self.time)

    @property
    def end(self) -> int:
        return self.start + self.duration_minutes


class ItineraryDay(BaseModel):
    model_config = ConfigDict(extra="forbid")

    day: int = Field(ge=1, strict=True)
    title: Label
    activities: DailyActivities[Activity]

    @model_validator(mode="after")
    def validate_activity_schedule(self) -> Self:
        previous = None

        for index, activity in enumerate(self.activities):
            context = {"index": index}

            if activity.overnight:
                if index != len(self.activities) - 1:
                    raise ValueError("Overnight transport must be the last stop.")
            elif activity.end + activity.transfer_minutes > 1440:
                raise PydanticCustomError(
                    "day_overflow",
                    "Finish activities and transfers by midnight.",
                    context,
                )

            if previous:
                if activity.start <= previous.start:
                    raise PydanticCustomError(
                        "activity_order",
                        "Use strictly increasing start times.",
                        context,
                    )

                if activity.start < previous.end:
                    raise PydanticCustomError(
                        "activity_overlap",
                        "Activities overlap.",
                        context,
                    )

                if activity.start < previous.end + previous.transfer_minutes:
                    raise PydanticCustomError(
                        "transfer_gap",
                        "Allow the full transfer after each activity.",
                        context,
                    )

            previous = activity

        return self


class TripItinerary(BaseModel):
    model_config = ConfigDict(extra="forbid")

    destination: Label
    duration_days: int = Field(ge=1, strict=True)
    currency: str = Field(pattern=r"^[A-Z]{3}$")
    days: ItineraryDays[ItineraryDay]

    estimated_total_cost: Cost | None = None
    recommendations: list[Label] = Field(default_factory=list, max_length=10)

    @model_validator(mode="after")
    def validate_day_consistency(self) -> Self:
        if self.duration_days != len(self.days):
            raise PydanticCustomError(
                "day_count",
                "Provide one day per planned date.",
            )

        if any(day.day != index for index, day in enumerate(self.days, 1)):
            raise PydanticCustomError(
                "day_sequence",
                "Number days consecutively from one.",
            )

        for index, day in enumerate(self.days):
            last = day.activities[-1]
            if not last.overnight:
                continue

            if index + 1 == len(self.days):
                raise ValueError("Overnight travel must finish within the itinerary.")

            arrival = last.overnight.arrival
            ready = arrival.hour * 60 + arrival.minute + last.transfer_minutes
            if self.days[index + 1].activities[0].start < ready:
                raise PydanticCustomError(
                    "overnight_overlap",
                    "Allow for arrival and transfer before the next day's first stop.",
                )

        return self


class ValidationIssue(BaseModel):
    code: str
    field: str
    message: str


class BudgetAssessment(BaseModel):
    currency: str
    known_cost: Decimal
    total_budget: Decimal | None
    category_costs: dict[str, Decimal]
    missing_categories: list[str]
    status: Literal[
        "WITHIN_ESTIMATED_BUDGET",
        "OVER_BUDGET",
        "INCOMPLETE",
        "NO_BUDGET",
    ]


class ItineraryValidationResult(BaseModel):
    errors: list[ValidationIssue]
    budget_assessment: BudgetAssessment


# Only application code supplies dates, venue evidence and budget assessments.
class VenueSource(BaseModel):
    destination: Label
    location: Label
    provider: Literal["venue_catalog", "attraction_feed"] = "venue_catalog"
    provider_place_id: Label | None = None


class PlannedActivity(Activity):
    duration_status: Literal[
        "MINIMUM_CHECKED", "ESTIMATED", "UNVERIFIED"
    ] = "UNVERIFIED"
    suggested_visit_minutes: int | None = Field(default=None, ge=1, le=1440)
    duration_warning: Label | None = None

    group_cost: Cost | None = None
    source_ids: list[str] = Field(default_factory=list, max_length=1)
    lat: float | None = Field(default=None, ge=-90, le=90)
    lng: float | None = Field(default=None, ge=-180, le=180)
    hours_checked: bool = False
    transfer_checked: bool = False
    route_to_next: RouteEstimate | None = None
    verification: ActivityVerification


class PlannedDay(ItineraryDay):
    date: CalendarDate
    activities: DailyActivities[PlannedActivity]


class PublishedItinerary(TripItinerary):
    days: ItineraryDays[PlannedDay]
    budget_assessment: BudgetAssessment
    feasibility: FeasibilityAssessment
    venue_sources: dict[str, VenueSource] = Field(default_factory=dict)

    @model_validator(mode="after")
    def validate_references(self) -> Self:
        for day in self.days:
            for activity in day.activities:
                if activity.attraction_id and activity.source_ids != [activity.attraction_id]:
                    raise ValueError("Attraction must match the published source.")

                for source_id in activity.source_ids:
                    source = self.venue_sources.get(source_id)
                    if (
                        source is None
                        or source.location.casefold() != activity.location.casefold()
                        or source.destination != self.destination
                    ):
                        raise ValueError("Invalid venue evidence reference.")

        return self
