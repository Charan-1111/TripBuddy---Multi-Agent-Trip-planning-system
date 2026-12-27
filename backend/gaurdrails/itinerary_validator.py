import re
from datetime import timedelta
from decimal import Decimal

from models import TravelIntent, TripItinerary
from models.travels import (
    Activity,
    BudgetAssessment,
    ItineraryValidationResult,
    ValidationIssue,
)
from services.schedule_evidence import same_destination

from .budget_validator import normalize_budget


UNSUPPORTED = re.compile(
    r"https?\s*:|www\.|://|[<>\[\]\n\r]|\b(?:javascript|data|mailto):|"
    r"\b[0-9a-f]{32}:[fh]\d+|\b(?:booked|confirmed|guaranteed|verified|reserved|available|"
    r"availability|fares?|flight\s+[a-z0-9]{2}\d+)\b|[₹$€£]",
    re.I,
)


def group_cost(activity: Activity, intent: TravelIntent) -> Decimal | None:
    if activity.estimated_cost is None:
        return None

    people = intent.adults + (intent.children or 0) + (intent.infants or 0)
    return normalize_budget(activity.estimated_cost, activity.cost_scope, people)


def assess_budget(plan: TripItinerary, intent: TravelIntent) -> BudgetAssessment:
    costs = {}
    missing = set()

    for day in plan.days:
        for activity in day.activities:
            amount = group_cost(activity, intent)
            if amount is None:
                missing.add(activity.category)
            else:
                costs[activity.category] = (
                    costs.get(activity.category, Decimal(0))
                    + amount
                )

            if activity.transfer_minutes and activity.category != "local_transport":
                missing.add("local_transport")

    # Flight status and hotel research supply no quotes. Allocations are not prices.
    for service in ("flight", "hotel"):
        if (
            service in (intent.requested_services or [])
            or getattr(intent, f"{service}_budget") is not None
        ):
            missing.add(service)

    known = sum(costs.values(), Decimal(0))
    total = (
        plan.estimated_total_cost
        if plan.estimated_total_cost is not None
        else known
    )

    if total > known:
        missing.add("unitemized")

    budget = None
    status = "NO_BUDGET"

    if intent.total_budget is not None:
        people = intent.adults + (intent.children or 0) + (intent.infants or 0)
        budget = normalize_budget(intent.total_budget, intent.total_budget_scope, people)

        if max(known, total) > budget:
            status = "OVER_BUDGET"
        else:
            status = "INCOMPLETE" if missing else "WITHIN_ESTIMATED_BUDGET"

    return BudgetAssessment(
        currency=plan.currency,
        known_cost=known,
        total_budget=budget,
        category_costs=costs,
        missing_categories=sorted(missing),
        status=status,
    )


def validate_itinerary_requirements(
    plan: TripItinerary, intent: TravelIntent
) -> ItineraryValidationResult:
    errors = []

    def reject(code, field, message):
        errors.append(ValidationIssue(code=code, field=field, message=message))

    if not same_destination(intent.destination, plan.destination):
        reject("DESTINATION", "destination", "Use the requested destination.")

    count = (intent.return_date - intent.departure_date).days + 1
    if plan.duration_days != count:
        reject("DURATION", "duration_days", "Use one numbered day per date, inclusive.")

    if plan.currency != (intent.currency or "INR"):
        reject("CURRENCY", "currency", "Use the requested currency.")

    labels = [plan.destination, *plan.recommendations]
    overnight = []

    for day in plan.days:
        labels.append(day.title)
        for activity in day.activities:
            labels.extend([activity.name, activity.location])

            if activity.overnight:
                overnight.append(activity.overnight.model_dump(mode="json"))
                expected = intent.departure_date + timedelta(days=day.day - 1)
                if activity.overnight.departure.date() != expected:
                    reject(
                        "TRANSPORT_DATE",
                        f"days.{day.day - 1}.activities",
                        "Use the planned day for overnight departure.",
                    )

    requested = [
        leg.model_dump(mode="json")
        for leg in intent.overnight_transports or []
    ]
    if overnight != requested:
        reject(
            "TRANSPORT_MISMATCH",
            "overnight_transports",
            "Use exactly the supplied overnight times and offsets in order.",
        )

    if any(UNSUPPORTED.search(text) for text in labels):
        reject(
            "UNSUPPORTED_CONTENT",
            "days",
            "Use plain suggestions without links, provider claims or prices.",
        )

    assessment = assess_budget(plan, intent)
    if (
        plan.estimated_total_cost is not None
        and plan.estimated_total_cost < assessment.known_cost
    ):
        reject(
            "UNDERSTATED_TOTAL",
            "estimated_total_cost",
            "Cover all listed activity costs in the estimate.",
        )

    if assessment.status == "OVER_BUDGET":
        reject(
            "OVER_BUDGET",
            "estimated_total_cost",
            "Reduce group costs to fit the budget.",
        )

    return ItineraryValidationResult(errors=errors, budget_assessment=assessment)
