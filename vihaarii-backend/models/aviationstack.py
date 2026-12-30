"""Aviationstack /flights fields consumed by the status adapter."""

from typing import Annotated, Literal, Self

from pydantic import AwareDatetime, BaseModel, Field, StringConstraints, field_validator, model_validator

NonBlank = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class RawAirline(BaseModel):
    name: NonBlank


class RawFlightNumber(BaseModel):
    iata: NonBlank


class RawEndpoint(BaseModel):
    iata: str = Field(pattern=r"^[A-Z]{3}$")
    scheduled: AwareDatetime
    airport: str | None = None
    terminal: str | None = None
    gate: str | None = None
    delay: int | None = Field(default=None, strict=True)

    @field_validator("scheduled", mode="before")
    @classmethod
    def require_timestamp(cls, value: object) -> str:
        if not isinstance(value, str) or "T" not in value:
            raise ValueError("Expected an ISO schedule timestamp")
        return value


class RawFlight(BaseModel):
    airline: RawAirline
    flight: RawFlightNumber
    flight_status: Literal["scheduled", "active", "landed", "cancelled", "incident", "diverted"]
    departure: RawEndpoint
    arrival: RawEndpoint

    @model_validator(mode="after")
    def validate_schedule(self) -> Self:
        if self.arrival.scheduled <= self.departure.scheduled:
            raise ValueError("Arrival must follow departure")
        return self
