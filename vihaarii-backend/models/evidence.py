from datetime import datetime
from typing import Literal
from uuid import uuid4

from pydantic import BaseModel, Field, model_validator

from .expense import ProviderPrice
from .flight import FlightCapabilities

Outcome = Literal["SUCCESS", "PARTIAL_SUCCESS", "FAILED", "NO_RESULTS"]


class FlightEvidence(BaseModel):
    source_id: str
    evidence_type: Literal["FLIGHT_STATUS"] = "FLIGHT_STATUS"
    flight_number: str = Field(pattern=r"^[A-Z0-9]{2,3}[0-9]{1,4}[A-Z]?$")
    origin_iata: str = Field(pattern=r"^[A-Z]{3}$")
    destination_iata: str = Field(pattern=r"^[A-Z]{3}$")
    operational_status: Literal["scheduled", "active", "landed", "cancelled", "diverted", "incident"]
    scheduled_departure: datetime | None = None
    scheduled_arrival: datetime | None = None


class HotelResearchEvidence(BaseModel):
    source_id: str
    evidence_type: Literal["HOTEL_RESEARCH"] = "HOTEL_RESEARCH"
    provider: Literal["tavily"] = "tavily"
    availability_verified: Literal[False] = False
    price_verified: Literal[False] = False


class TravelEvidence(BaseModel):
    snapshot_id: str = Field(default_factory=lambda: uuid4().hex)
    request_id: str | None = None
    request_fingerprint: str | None = None
    selected_prices: tuple[ProviderPrice, ...] = Field(default_factory=tuple, max_length=2)
    flights: list[FlightEvidence] = Field(default_factory=list, max_length=10)
    hotel_research: list[HotelResearchEvidence] = Field(default_factory=list, max_length=5)
    flight_status: Outcome | None = None
    hotel_status: Outcome | None = None
    geocoding_failed: bool = False
    flight_capabilities: FlightCapabilities = Field(default_factory=FlightCapabilities)

    @model_validator(mode="after")
    def validate_sources(self):
        for prefix, records in (("F", self.flights), ("H", self.hotel_research)):
            for index, record in enumerate(records, 1):
                if record.source_id != f"{self.snapshot_id}:{prefix}{index}":
                    raise ValueError("Source does not match this evidence snapshot.")
        categories = set()
        sources = set()
        for price in self.selected_prices:
            if not price.source_id.startswith(f"{self.snapshot_id}:P"):
                raise ValueError("Selected price belongs to another evidence snapshot.")
            if price.category in categories or price.source_id in sources:
                raise ValueError("Duplicate selected price.")
            categories.add(price.category)
            sources.add(price.source_id)
        return self

    def planning_summary(self) -> dict:
        return {
            "flight_status": self.flight_status,
            "hotel_status": self.hotel_status,
            "hotel_research_count": len(self.hotel_research),
            "flight_capabilities": self.flight_capabilities.model_dump(),
        }
