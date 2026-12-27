import logging

from gaurdrails.budget_validator import normalize_budget
from models import PublishedItinerary, TravelIntent
from models.responses import BudgetSummary, TravelResponse, WarningMessage, outcome
from services.evidence_builder import current_evidence
from services.expense_reconciliation import assess_budget, party_size
from services.telemetry import metric

logger = logging.getLogger(__name__)


def public_response(state: dict, thread_id: str) -> dict:
    clarification = state["clarification_required"]
    intent = state.get("travel_intent") or {}
    services = set() if clarification else set(intent.get("requested_services") or [])
    evidence = current_evidence(state)
    statuses = {}
    warnings = []
    providers = {}

    def warn(code, message):
        warnings.append(WarningMessage(code=code, message=message))

    for service in ("flight", "hotel"):
        if service not in services:
            continue
        status = getattr(evidence, f"{service}_status") or "FAILED"
        statuses[service] = status
        key = f"{service}_results"
        result = state.get(key)
        if result and result["status"] == status:
            providers[key] = result
        if service == "flight" and intent.get("requires_live_fares"):
            if status == "SUCCESS":
                statuses[service] = "PARTIAL_SUCCESS"
            warn("LIVE_FARES_UNSUPPORTED", "The flight status provider cannot supply live fares.")
        if status == "FAILED":
            warn(f"{service.upper()}_SEARCH_FAILED", f"Could not retrieve {service} data.")
        elif status == "NO_RESULTS":
            warn(f"{service.upper()}_NO_RESULTS", f"No matching {service} records were returned.")
        elif service == "flight":
            warn("FARES_UNVERIFIED", "Fares, seat availability and requested dates are unverified.")
        else:
            warn("HOTEL_RESEARCH_ONLY", "Hotel prices and room availability are unverified.")

    plan = state.get("itinerary") if "itinerary" in services else None
    errors = state.get("itinerary_validation_errors", []) if "itinerary" in services else []
    budget = None
    if services:
        trip = TravelIntent.model_validate(intent)
        total = None
        if trip.total_budget is not None:
            total = normalize_budget(trip.total_budget, trip.total_budget_scope, party_size(trip))
        budget = BudgetSummary(
            currency=trip.currency, total_budget=total, unknown_categories=sorted(services)
        )
    if "itinerary" in services:
        statuses["itinerary"] = "SUCCESS" if plan else "VALIDATION_FAILED"
        if not plan:
            warn("ITINERARY_UNAVAILABLE", "A valid itinerary could not be generated.")
        else:
            published = PublishedItinerary.model_validate(plan)
            costs = published.budget_assessment
            checked = assess_budget(published, trip, evidence.selected_prices)
            if checked != costs:
                raise ValueError("Published costs do not match the current evidence.")
            budget = BudgetSummary.from_assessment(costs)
            if costs.missing_categories:
                warn("INCOMPLETE_COSTS", "The full trip cost is unknown.")
            if plan["feasibility"]["status"] != "CHECKS_PASSED":
                warn("SCHEDULE_UNVERIFIED", "Some schedule details could not be verified.")
    if state.get("response_validation_errors"):
        warn("OUTPUT_FALLBACK", "Used the default ordering of validated sources.")

    response = TravelResponse(
        thread_id=thread_id,
        answer=state["validated_answer"],
        travel_intent=intent,
        clarification_required=clarification,
        missing_fields=state.get("missing_fields", []),
        itinerary=plan,
        itinerary_validation_errors=errors,
        planning_status=outcome(statuses, clarification),
        service_status=statuses,
        warnings=warnings,
        budget=budget,
        itinerary_attempts=state["itinerary_attempts"],
        output_attempts=state["output_attempts"],
        llm_calls=state["llm_calls"],
        **providers,
    )
    metric("planning_outcomes_total", status=response.planning_status)
    logger.info(
        "planning request=%s status=%s calls=%d fallback=%s",
        state["request_id"], response.planning_status, response.llm_calls,
        bool(state.get("response_validation_errors")),
    )
    return response.model_dump(mode="json")
