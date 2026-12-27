from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Label = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=150)]
Cost = Annotated[float, Field(strict=True, ge=0, allow_inf_nan=False)]


class Activity(BaseModel):
    model_config = ConfigDict(extra="forbid")
    time: str = Field(pattern=r"^(?:[01][0-9]|2[0-3]):[0-5][0-9]$")
    name: Label
    location: Label
    estimated_cost: Cost | None = None


class ItineraryDay(BaseModel):
    model_config = ConfigDict(extra="forbid")
    day: int = Field(ge=1, strict=True)
    title: Label
    activities: list[Activity] = Field(min_length=1, max_length=12)


class TripItinerary(BaseModel):
    model_config = ConfigDict(extra="forbid")
    destination: Label
    duration_days: int = Field(ge=1, strict=True)
    currency: str = Field(pattern=r"^[A-Z]{3}$")
    days: list[ItineraryDay] = Field(min_length=1)
    estimated_total_cost: Cost | None = None
    recommendations: list[Label] = Field(default_factory=list, max_length=10)
