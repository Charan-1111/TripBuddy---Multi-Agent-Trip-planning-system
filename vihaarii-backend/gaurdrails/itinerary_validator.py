import re
from datetime import timedelta

from models import TravelIntent, TripItinerary
from models.expense import ProviderPrice
from models.travels import ItineraryValidationResult, ValidationIssue
from services.expense_reconciliation import assess_budget
from services.schedule_evidence import same_destination

from .budget_validator import is_valid_currency


UNSUPPORTED = re.compile(
    r"https?\s*:|www\.|://|[<>\[\]\n\r]|\b(?:javascript|data|mailto):|"
    r"\b[0-9a-f]{32}:[fh]\d+|\b(?:booked|confirmed|guaranteed|verified|reserved|available|"
    r"availability|fares?|flight\s+[a-z0-9]{2}\d+)\b|[₹$€£]",
    re.I,
)


def validate_itinerary_requirements(
    plan: TripItinerary,
    intent: TravelIntent,
    quotes: tuple[ProviderPrice, ...] = (),
) -> ItineraryValidationResult:
    errors = []

    def reject(code, field, message):
        errors.append(ValidationIssue(code=code, field=field, message=message))

    if not same_destination(intent.destination, plan.destination):
        reject("DESTINATION", "destination", "Use the requested destination.")

    count = (intent.return_date - intent.departure_date).days + 1
    if plan.duration_days != count:
        reject("DURATION", "duration_days", "Use one numbered day per date, inclusive.")

    if (
        not is_valid_currency(plan.currency)
        or plan.currency != (intent.currency or "INR")
        or any(price.currency != plan.currency for price in quotes)
    ):
        reject("CURRENCY", "currency", "Use one valid currency for all prices and budgets.")
        return ItineraryValidationResult(errors=errors, budget_assessment=None)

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

    assessment = assess_budget(plan, intent, quotes)
    if assessment.status == "OVER_BUDGET":
        reject(
            "OVER_BUDGET",
            "budget_assessment",
            f"Known costs exceed the group budget by at least "
            f"{assessment.currency} {assessment.budget_exceeded_by}. Reduce costs.",
        )

    return ItineraryValidationResult(errors=errors, budget_assessment=assessment)
