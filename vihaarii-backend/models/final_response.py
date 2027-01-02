from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


from constants.search_limits import MAX_DISPLAY_FLIGHTS, MAX_DISPLAY_HOTELS


class EvidenceClaim(BaseModel):
    model_config = ConfigDict(extra="forbid")
    source_id: str = Field(max_length=48)
    claim_type: Literal["FLIGHT_STATUS", "HOTEL_RESEARCH"]


class FinalTravelDraft(BaseModel):
    model_config = ConfigDict(extra="forbid")
    claims: list[EvidenceClaim] = Field(max_length=MAX_DISPLAY_FLIGHTS + MAX_DISPLAY_HOTELS)
