from typing import Literal

from pydantic import AwareDatetime, BaseModel, Field

TravelMode = Literal["DRIVING", "WALKING", "CYCLING", "TRANSIT"]


class RouteEstimate(BaseModel):
    source_id: str
    provider: str
    origin_place_id: str
    destination_place_id: str
    travel_mode: TravelMode
    distance_meters: int = Field(ge=0, strict=True)
    duration_seconds: int = Field(ge=0, strict=True)
    traffic_considered: bool = False
    retrieved_at: AwareDatetime

    @property
    def minutes(self) -> int:
        return (self.duration_seconds + 59) // 60
