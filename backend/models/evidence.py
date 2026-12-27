from datetime import datetime
from typing import Literal
from uuid import uuid4

from pydantic import BaseModel, Field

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
    flights: list[FlightEvidence] = Field(default_factory=list, max_length=10)
    hotel_research: list[HotelResearchEvidence] = Field(default_factory=list, max_length=5)
    flight_status: Outcome | None = None
    hotel_status: Outcome | None = None
    geocoding_failed: bool = False
    flight_capabilities: FlightCapabilities = Field(default_factory=FlightCapabilities)

    def planning_summary(self) -> dict:
        return {
            "flight_status": self.flight_status,
            "hotel_status": self.hotel_status,
            "hotel_research_count": len(self.hotel_research),
            "flight_capabilities": self.flight_capabilities.model_dump(),
        }
