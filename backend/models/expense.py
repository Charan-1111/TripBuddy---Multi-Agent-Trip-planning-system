from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

Money = Annotated[Decimal, Field(ge=0, allow_inf_nan=False)]
Currency = Annotated[str, Field(pattern=r"^[A-Z]{3}$")]
Scope = Literal["PER_GROUP", "PER_PERSON", "PER_ROOM"]
Basis = Literal["ONE_TIME", "PER_NIGHT", "TOTAL_STAY"]


class ProviderPrice(BaseModel):
    """One selected, validated quote. Only provider adapters can supply these."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    provider: str = Field(min_length=1, max_length=80)
    source_id: str = Field(min_length=1, max_length=150)
    request_fingerprint: str | None = None
    retrieved_at: datetime | None = None
    expires_at: datetime | None = None
    category: Literal["flight", "hotel"]
    amount: Money
    currency: Currency
    cost_scope: Scope
    pricing_basis: Basis

    @model_validator(mode="after")
    def validate_basis(self) -> Self:
        if self.provider.strip().lower() in {"", "aviationstack", "tavily", "itinerary"}:
            raise ValueError("This source cannot verify prices.")
        if self.category == "flight":
            if self.cost_scope == "PER_ROOM" or self.pricing_basis != "ONE_TIME":
                raise ValueError("Flight quotes must price the selected journey.")
        elif self.pricing_basis == "ONE_TIME":
            raise ValueError("Specify per-night or total-stay hotel pricing.")
        return self


class Expense(BaseModel):
    category: str
    source_id: str
    provider: str | None = None
    amount: Money | None
    currency: Currency
    cost_scope: Scope | None
    pricing_basis: Basis | None
    group_cost: Money | None
    verification_status: Literal["VERIFIED", "ESTIMATED", "UNKNOWN"]


class BudgetAssessment(BaseModel):
    currency: Currency
    expenses: list[Expense]
    verified_cost: Money
    estimated_cost: Money
    known_cost: Money
    total_budget: Money | None
    remaining_budget: Money | None
    budget_exceeded_by: Money | None
    category_costs: dict[str, Money]
    missing_categories: list[str]
    status: Literal[
        "NO_BUDGET",
        "UNKNOWN",
        "PARTIALLY_VERIFIED",
        "WITHIN_ESTIMATED_BUDGET",
        "WITHIN_VERIFIED_BUDGET",
        "OVER_BUDGET",
    ]
