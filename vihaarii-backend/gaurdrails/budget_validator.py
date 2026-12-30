import pycountry
from decimal import Decimal


from graph import TravelState
from models import TravelIntent


def is_valid_currency(currency : str) -> bool:
    code = currency.strip().upper()

    return (
        code not in {"XXX", "XTS"}
        and pycountry.currencies.get(
            alpha_3= code
        ) is not None
    )


def normalize_budget(amount : Decimal, scope : str, travellers : int) -> Decimal:
    # Calculation is correct but the current logic is considering the infants and children as w
    if scope == "PER_PERSON":
        return amount * travellers

    return amount

def budget_validator(intent : TravelIntent) -> list[str]:
    issues : list[str] = []

    budgets = {
        "total_budget" : (
            intent.total_budget,
            intent.total_budget_scope
        ),
        "flight_budget" : (
            intent.flight_budget,
            intent.flight_budget_scope
        ),
        "hotel_budget" : (
            intent.hotel_budget,
            intent.hotel_budget_scope
        )
    }

    # Checking if any budgets are provided
    provided_budgets = {
        name : (amount, scope)
        for name, (amount, scope) in budgets.items()
        if amount is not None
    }

    if not provided_budgets:
        return issues


    # Validating currency
    if not intent.currency:
        issues.append("currency")
    elif not is_valid_currency(intent.currency):
        issues.append("invalid_currency")


    # Validating budget scopes
    for name, (_, scope) in provided_budgets.items():
        if scope is None:
            issues.append(f"{name}_scope")

    # Cannot compare amouts with unresolved scopes or currency
    if issues:
        return issues

    # Calculating traveller count
    if intent.adults is None:
        return ["adults"]

    travellers = (
        intent.adults
        + (intent.children or 0)
        + (intent.infants or 0)
    )

    # Calculating equivalent group budgets
    normalized = {
        name : normalize_budget(amount, scope, travellers)
        for name, (amount, scope) in provided_budgets.items()
    }

    total_budget = normalized.get("total_budget")
    flight_budget = normalized.get("flight_budget")
    hotel_budget = normalized.get("hotel_budget")

    if total_budget is None:
        return issues

    if flight_budget is not None and flight_budget > total_budget:
        issues.append("flight_budget_exceeds_total")

    if hotel_budget is not None and hotel_budget > total_budget:
        issues.append("hotel_budget_exceeds_total")

    allocated_budget = (
        (flight_budget or Decimal("0"))
        + (hotel_budget or Decimal("0"))
    )

    if allocated_budget > total_budget and not issues:
        issues.append("allocated_budget_exceeds_total")

    return issues