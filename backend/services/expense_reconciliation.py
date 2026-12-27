from decimal import Decimal

from gaurdrails.budget_validator import normalize_budget
from models.expense import BudgetAssessment, Expense, ProviderPrice
from models.travel_intent import TravelIntent
from models.travels import Activity, TripItinerary


def party_size(intent: TravelIntent) -> int:
    return intent.adults + (intent.children or 0) + (intent.infants or 0)


def group_cost(activity: Activity, intent: TravelIntent) -> Decimal | None:
    if activity.estimated_cost is None:
        return None
    return normalize_budget(activity.estimated_cost, activity.cost_scope, party_size(intent))


def quote_expense(quote: ProviderPrice, intent: TravelIntent) -> Expense:
    units = {
        "PER_GROUP": 1,
        "PER_PERSON": party_size(intent),
        "PER_ROOM": intent.rooms,
    }[quote.cost_scope]
    if quote.pricing_basis == "PER_NIGHT":
        nights = (
            (intent.return_date - intent.departure_date).days
            if intent.departure_date and intent.return_date
            else 0
        )
        units = units * nights if units and nights > 0 else None

    return Expense(
        **quote.model_dump(exclude={"request_fingerprint", "retrieved_at", "expires_at"}),
        group_cost=quote.amount * units if units else None,
        verification_status="VERIFIED" if units else "UNKNOWN",
    )


def reconcile_expenses(
    expenses: list[Expense],
    currency: str,
    budget: Decimal | None,
) -> BudgetAssessment:
    costs = {}
    missing = set()
    verified = Decimal(0)
    estimated = Decimal(0)
    has_estimates = False

    for expense in expenses:
        if expense.currency != currency:
            raise ValueError("Expense currency differs from the itinerary currency.")

        amount = expense.group_cost
        if amount is None or expense.verification_status == "UNKNOWN":
            missing.add(expense.category)
            continue

        costs[expense.category] = costs.get(expense.category, Decimal(0)) + amount
        if expense.verification_status == "VERIFIED":
            verified += amount
        else:
            estimated += amount
            has_estimates = True

    known = verified + estimated
    remaining = exceeded = None
    if budget is None:
        status = "NO_BUDGET"
    elif known > budget:
        status = "OVER_BUDGET"
        remaining = Decimal(0)
        exceeded = known - budget
    elif not costs:
        status = "UNKNOWN"
    elif missing:
        status = "PARTIALLY_VERIFIED"
    else:
        remaining = budget - known
        exceeded = Decimal(0)
        status = (
            "WITHIN_ESTIMATED_BUDGET" if has_estimates else "WITHIN_VERIFIED_BUDGET"
        )

    return BudgetAssessment(
        currency=currency,
        expenses=expenses,
        verified_cost=verified,
        estimated_cost=estimated,
        known_cost=known,
        total_budget=budget,
        remaining_budget=remaining,
        budget_exceeded_by=exceeded,
        category_costs=costs,
        missing_categories=sorted(missing),
        status=status,
    )


def unknown(category: str, currency: str, source_id: str) -> Expense:
    return Expense(
        category=category,
        source_id=source_id,
        amount=None,
        currency=currency,
        cost_scope=None,
        pricing_basis=None,
        group_cost=None,
        verification_status="UNKNOWN",
    )


def assess_budget(
    plan: TripItinerary,
    intent: TravelIntent,
    quotes: tuple[ProviderPrice, ...] = (),
) -> BudgetAssessment:
    if intent.currency and intent.currency != plan.currency:
        raise ValueError("Budget currency differs from the itinerary currency.")

    expenses = []
    for day in plan.days:
        for index, activity in enumerate(day.activities):
            source = f"days.{day.day - 1}.activities.{index}"
            amount = group_cost(activity, intent)
            expense = Expense(
                category=activity.category,
                source_id=source,
                provider="itinerary",
                amount=activity.estimated_cost,
                currency=plan.currency,
                cost_scope=activity.cost_scope,
                pricing_basis="ONE_TIME",
                group_cost=amount,
                verification_status="UNKNOWN" if amount is None else "ESTIMATED",
            )
            expenses.append(expense)
            if activity.transfer_minutes and activity.category != "local_transport":
                expenses.append(unknown("local_transport", plan.currency, f"{source}.transfer"))

    selected = {quote.category: quote for quote in quotes}
    if len(selected) != len(quotes):
        raise ValueError("Only one selected quote per service is supported.")

    for service in ("flight", "hotel"):
        requested = service in (intent.requested_services or [])
        allocated = getattr(intent, f"{service}_budget") is not None
        if not (requested or allocated):
            continue
        if service in selected:
            expenses.append(quote_expense(selected[service], intent))
        else:
            expenses.append(unknown(service, plan.currency, f"{service}_results"))

    budget = None
    if intent.total_budget is not None:
        budget = normalize_budget(
            intent.total_budget, intent.total_budget_scope, party_size(intent)
        )
    return reconcile_expenses(expenses, plan.currency, budget)
