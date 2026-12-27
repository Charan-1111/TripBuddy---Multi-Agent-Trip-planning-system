from typing import Literal

from pydantic import BaseModel, Field


class ActivityVerification(BaseModel):
    location: Literal["MATCHED", "UNVERIFIED", "NOT_APPLICABLE"]
    opening_hours: Literal["WITHIN_HOURS", "UNKNOWN", "NOT_APPLICABLE"]
    visit_duration: Literal["MINIMUM_CHECKED", "ESTIMATED", "UNVERIFIED"]
    transfer: Literal["ROUTE_CHECKED", "ESTIMATED", "UNKNOWN", "NOT_APPLICABLE"]


class FeasibilityIssue(BaseModel):
    code: str
    field: str
    severity: Literal["WARNING", "ERROR"]
    message: str
    source_id: str | None = None


class FeasibilityAssessment(BaseModel):
    status: Literal[
        "CHECKS_PASSED", "PARTIALLY_VERIFIED", "INFEASIBLE", "UNVERIFIED"
    ] = "UNVERIFIED"
    issues: list[FeasibilityIssue] = Field(default_factory=list)
    opening_hours_checked: int = 0
    routes_checked: int = 0
    activities_checked: int = 0
