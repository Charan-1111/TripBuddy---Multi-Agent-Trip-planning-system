from typing import Annotated

from pydantic import BaseModel, Field, model_validator

from .travels import Label

Minutes = Annotated[int, Field(strict=True, ge=1, le=1440)]


class VisitGuidance(BaseModel):
    category: Label | None = None
    minimum_visit_minutes: Minutes | None = None
    recommended_visit_minutes: Minutes | None = None
    minimum_verified: bool = Field(default=False, strict=True)

    @model_validator(mode="after")
    def validate_guidance(self):
        minimum = self.minimum_visit_minutes
        recommended = self.recommended_visit_minutes

        if self.minimum_verified and minimum is None:
            raise ValueError("A verified minimum requires a duration.")

        if minimum and recommended and recommended < minimum:
            raise ValueError("Recommended visit cannot be shorter than the minimum.")

        return self


class Attraction(VisitGuidance):
    source_id: Label
    provider: Label
    provider_place_id: Label
    name: Label
    address: str | None = None
    latitude: float = Field(ge=-90, le=90, allow_inf_nan=False)
    longitude: float = Field(ge=-180, le=180, allow_inf_nan=False)
    timezone: str | None = None
