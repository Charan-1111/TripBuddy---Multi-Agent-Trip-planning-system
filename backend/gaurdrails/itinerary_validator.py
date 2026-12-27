import re
from decimal import Decimal

from models import TravelIntent, TripItinerary
from .budget_validator import normalize_budget

# Defense in depth for suggestion text. Provider facts are rendered separately.
UNSUPPORTED = re.compile(
    r"https?\s*:|www\.|://|[<>\[\]\n\r]|\b(?:javascript|data|mailto):|"
    r"\b[0-9a-f]{32}:[fh]\d+|\b(?:booked|confirmed|guaranteed|verified|reserved|available|"
    r"availability|fares?|flight\s+[a-z0-9]{2}\d+)\b|[₹$€£]",
    re.I,
)


def validate_itinerary(plan: TripItinerary, intent: TravelIntent) -> list[str]:
    errors = []
    if plan.destination.casefold() != intent.destination.strip().casefold():
        errors.append("Use the requested destination.")
    count = (intent.return_date - intent.departure_date).days + 1
    if plan.duration_days != count or [day.day for day in plan.days] != list(range(1, count + 1)):
        errors.append("Use one numbered day per date, inclusive and in order.")
    if plan.currency != (intent.currency or "INR"):
        errors.append("Use the requested currency.")

    labels = [plan.destination, *plan.recommendations]
    subtotal = Decimal(0)
    for day in plan.days:
        labels.append(day.title)
        for activity in day.activities:
            labels.extend([activity.name, activity.location])
            subtotal += Decimal(str(activity.estimated_cost or 0))
    if any(UNSUPPORTED.search(text) for text in labels):
        errors.append("Use plain activity suggestions without links, provider claims or prices.")
    total = Decimal(str(plan.estimated_total_cost)) if plan.estimated_total_cost is not None else subtotal
    if total < subtotal:
        errors.append("The estimate must cover all listed activity costs.")
    if intent.total_budget is not None:
        people = intent.adults + (intent.children or 0) + (intent.infants or 0)
        budget = normalize_budget(intent.total_budget, intent.total_budget_scope, people)
        if max(subtotal, total) > budget:
            errors.append("Reduce the known group costs to fit the budget.")
    return errors
