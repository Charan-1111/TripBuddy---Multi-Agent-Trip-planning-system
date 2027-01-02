from datetime import timedelta
from typing import Literal, Self

from pydantic import BaseModel, Field, model_validator

from .expense import BudgetAssessment, Money
from .flight import FlightProviderResult
from .hotel import HotelSearchResult
from .provider import ProviderResult
from .travel_intent import TravelIntent
from .travels import PublishedItinerary, ValidationIssue

PlanningStatus = Literal["CLARIFICATION_REQUIRED", "COMPLETE", "PARTIAL", "FAILED"]
ServiceStatus = Literal[
    "SUCCESS", "PARTIAL_SUCCESS", "FAILED", "NO_RESULTS", "VALIDATION_FAILED"
]


def search_service_status(service: str, status: str, intent: TravelIntent) -> str:
    """A successful search cannot satisfy a request for verified live pricing."""
    if status == "SUCCESS":
        if service == "flight" and intent.requires_live_fares:
            return "PARTIAL_SUCCESS"
        if service == "hotel" and intent.requires_live_hotel_prices:
            return "PARTIAL_SUCCESS"
    return status


class FlightStatusResults(FlightProviderResult):
    price: None = None
    availability: Literal["UNKNOWN"] = "UNKNOWN"


class HotelResearchResults(ProviderResult[HotelSearchResult]):
    data_type: Literal["HOTEL_RESEARCH"] = "HOTEL_RESEARCH"
    price: None = None
    availability: Literal["UNKNOWN"] = "UNKNOWN"


class WarningMessage(BaseModel):
    code: str
    message: str


class BudgetSummary(BaseModel):
    currency: str | None = None
    status: str = "UNKNOWN"
    total_budget: Money | None = None
    known_subtotal: Money | None = None
    remaining_allocation: Money | None = None
    verified_trip_total: Money | None = None
    unknown_categories: list[str] = Field(default_factory=list)

    @classmethod
    def from_assessment(cls, costs: BudgetAssessment) -> Self:
        return cls(
            currency=costs.currency,
            status=costs.status,
            total_budget=costs.total_budget,
            known_subtotal=costs.known_cost if costs.category_costs else None,
            remaining_allocation=costs.remaining_budget,
            unknown_categories=costs.missing_categories,
        )


def outcome(statuses: dict[str, str], clarification: bool) -> PlanningStatus:
    if clarification:
        return "CLARIFICATION_REQUIRED"
    if statuses and all(s == "SUCCESS" for s in statuses.values()):
        return "COMPLETE"
    if any(s in {"SUCCESS", "PARTIAL_SUCCESS"} for s in statuses.values()):
        return "PARTIAL"
    return "FAILED"


class TravelResponse(BaseModel):
    success: bool = True
    thread_id: str
    answer: str = Field(min_length=1)
    travel_intent: TravelIntent | None = None
    clarification_required: bool = False
    missing_fields: list[str] = Field(default_factory=list)
    flight_results: FlightStatusResults | None = None
    hotel_results: HotelResearchResults | None = None
    itinerary: PublishedItinerary | None = None
    itinerary_validation_errors: list[ValidationIssue] = Field(default_factory=list)
    planning_status: PlanningStatus
    service_status: dict[str, ServiceStatus]
    warnings: list[WarningMessage] = Field(default_factory=list)
    budget: BudgetSummary | None = None
    itinerary_attempts: int = Field(default=0, ge=0, le=3)
    output_attempts: int = Field(default=0, ge=0, le=2)
    llm_calls: int = Field(default=0, ge=0)

    @model_validator(mode="after")
    def check_contract(self) -> Self:
        intent = self.travel_intent
        requested = set(intent.requested_services or []) if intent else set()
        if self.clarification_required:
            requested.clear()
            if self.itinerary_attempts or self.output_attempts:
                raise ValueError("Clarification cannot include generation attempts.")
            if self.budget or self.itinerary_validation_errors:
                raise ValueError("Clarification cannot include planning data.")
        if set(self.service_status) != requested:
            raise ValueError("Service status must match the requested services.")
        if self.planning_status != outcome(self.service_status, self.clarification_required):
            raise ValueError("Inconsistent planning outcome.")
        if self.llm_calls < self.itinerary_attempts + self.output_attempts:
            raise ValueError("Inconsistent invocation count.")

        for key, result in (("flight", self.flight_results), ("hotel", self.hotel_results)):
            if key not in requested:
                if result is not None:
                    raise ValueError("Unrequested provider data.")
                continue
            expected_provider = "aviationstack" if key == "flight" else "tavily"
            if result and result.results and result.provider != expected_provider:
                raise ValueError("Unexpected source for provider records.")
            status = result.status if result else "FAILED"
            status = search_service_status(key, status, intent)
            if self.service_status[key] != status:
                raise ValueError("Provider outcome mismatch.")
            if result and bool(result.results) != (status in {"SUCCESS", "PARTIAL_SUCCESS"}):
                raise ValueError("Provider outcome contradicts the returned records.")
        if self.flight_results and any(self.flight_results.capabilities.model_dump().values()):
            raise ValueError("Flight status cannot verify offers.")

        if self.itinerary:
            plan = self.itinerary
            if self.service_status.get("itinerary") != "SUCCESS" or self.itinerary_validation_errors:
                raise ValueError("Cannot publish a rejected itinerary.")
            if not self.itinerary_attempts or not intent.departure_date:
                raise ValueError("Itinerary requires a validated generation.")
            if plan.destination != intent.destination or plan.currency != (intent.currency or "INR"):
                raise ValueError("Itinerary does not match the accepted trip.")
            if plan.days[-1].date != intent.return_date or any(
                day.date != intent.departure_date + timedelta(days=day.day - 1)
                for day in plan.days
            ):
                raise ValueError("Itinerary dates differ from the requested dates.")
            if plan.feasibility.status == "INFEASIBLE" or any(
                issue.severity == "ERROR" for issue in plan.feasibility.issues
            ):
                raise ValueError("Infeasible itinerary.")
            costs = plan.budget_assessment
            expected = None if costs.missing_categories else costs.known_cost
            if costs.status == "OVER_BUDGET" or plan.estimated_total_cost != expected:
                raise ValueError("Inconsistent itinerary costs.")
            if self.budget != BudgetSummary.from_assessment(costs):
                raise ValueError("Budget status mismatch.")
        elif self.service_status.get("itinerary") not in (None, "VALIDATION_FAILED", "FAILED"):
            raise ValueError("Missing successful itinerary.")
        if self.budget and not self.itinerary and (
            self.budget.status != "UNKNOWN" or self.budget.known_subtotal is not None
            or self.budget.remaining_allocation is not None
        ):
            raise ValueError("Cannot establish trip totals without a validated plan.")
        if self.budget and self.budget.verified_trip_total is not None:
            raise ValueError("Current providers do not verify complete trip prices.")
        return self


class ErrorResponse(BaseModel):
    success: bool = False
    error: str
