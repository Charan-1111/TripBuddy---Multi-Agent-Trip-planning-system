import json
import logging
import os
import time

from pydantic import ValidationError

from gaurdrails.feasibility_validator import (
    assess_feasibility,
    validate_time_windows,
)
from models.feasibility import FeasibilityAssessment
from tools.routing_tool import RouteCache
from gaurdrails.generation_errors import generation_failure, schema_issues
from models.travels import BudgetAssessment, PublishedItinerary, ValidationIssue
from services.schedule_evidence import check_schedule

from langchain_core.messages import HumanMessage, SystemMessage

from constants.agent_policies import COMMON_TRAVEL_POLICY
from constants.itinerary_policies import ITINERARY_POLICY
from graph import TravelState
from gaurdrails.itinerary_validator import validate_itinerary_requirements
from services.expense_reconciliation import reconcile_expenses, unknown
from llm.groq import llm
from models import TravelIntent, TripItinerary
from services.evidence_builder import current_evidence
from tools.attraction_tool import research_attractions
from utils.flight_constraints import get_flight_constraints


structured_llm = llm.with_structured_output(TripItinerary, method="json_schema")


def publish_itinerary(
    plan: TripItinerary,
    intent: TravelIntent,
    days: list[dict],
    budget: BudgetAssessment,
    candidates: dict,
    feasibility: FeasibilityAssessment,
) -> dict:
    sources = {}
    amounts = {expense.source_id: expense.group_cost for expense in budget.expenses}

    for day, published_day in zip(plan.days, days, strict=True):
        for index, record in enumerate(published_day["activities"]):
            record["group_cost"] = amounts[f"days.{day.day - 1}.activities.{index}"]
            for source_id in record.get("source_ids", []):
                sources[source_id] = {
                    "destination": intent.destination,
                    "location": record["location"],
                }
                if source_id in candidates:
                    attraction, _ = candidates[source_id]
                    sources[source_id].update(
                        provider=attraction.provider,
                        provider_place_id=attraction.provider_place_id,
                    )

    output = plan.model_dump()
    output.update(
        destination=intent.destination,
        days=days,
        budget_assessment=budget,
        venue_sources=sources,
        feasibility=feasibility,
    )
    output["estimated_total_cost"] = (
        None if budget.missing_categories else budget.known_cost
    )

    return PublishedItinerary.model_validate(output).model_dump(mode="json")


def itinerary_agent(state: TravelState):
    intent = TravelIntent.model_validate(state["travel_intent"])
    evidence = current_evidence(state)
    candidates = research_attractions(intent, evidence.snapshot_id)
    mode = intent.travel_mode or "DRIVING"
    routes = RouteCache(mode, evidence.snapshot_id)
    configured_buffer = os.getenv("ROUTE_BUFFER_MINUTES", "0")
    if not configured_buffer.isdecimal() or len(configured_buffer) > 4:
        configured_buffer = "0"
    buffer_minutes = min(int(configured_buffer), 1440)
    summary = evidence.planning_summary()
    summary["attractions"] = [
        candidate.model_dump(
            include={
                "source_id",
                "name",
                "category",
                "latitude",
                "longitude",
                "minimum_visit_minutes",
                "recommended_visit_minutes",
                "minimum_verified",
            },
            exclude_none=True,
        )
        for candidate, _ in candidates.values()
    ]
    constraints = get_flight_constraints(
        {"capabilities": summary["flight_capabilities"]}
    )

    requirements = intent.model_dump(
        mode="json",
        exclude_none=True,
        include={
            "destination",
            "destination_region",
            "destination_country_code",
            "departure_date",
            "return_date",
            "adults",
            "children",
            "infants",
            "travel_style",
            "interests",
            "dietary_preferences",
            "accessibility_requirements",
            "places_to_avoid",
            "travel_pace",
            "overnight_transports",
            "arrival_time",
            "departure_time",
            "arrival_buffer_minutes",
            "departure_buffer_minutes",
            "hotel_check_in",
            "hotel_check_out",
            "total_budget",
            "total_budget_scope",
            "hotel_budget",
            "hotel_budget_scope",
            "flight_budget",
            "flight_budget_scope",
            "requested_services",
        },
    )

    payload = {
        "travel_requirements": requirements,
        "planning_evidence": summary,
        "local_travel_mode": mode,
        "route_buffer_minutes": buffer_minutes,
        "currency": intent.currency or "INR",
    }
    data = HumanMessage(content=json.dumps(payload, ensure_ascii=False))

    errors = []
    itinerary = None

    for attempt in range(1, 4):
        feedback = [f"{issue.field}: {issue.message}" for issue in errors[:5]]
        policy = "\n".join(
            [COMMON_TRAVEL_POLICY, ITINERARY_POLICY, *constraints, *feedback]
        )

        try:
            draft = structured_llm.invoke([SystemMessage(content=policy), data])
            plan = TripItinerary.model_validate(draft)
        except ValidationError as exc:
            errors = schema_issues(exc)
            continue
        except Exception as exc:
            code, retry = generation_failure(exc)

            logging.getLogger(__name__).warning(
                "Itinerary attempt %d failed: %s", attempt, code
            )

            message = (
                "Return a valid structured itinerary."
                if code == "INVALID_OUTPUT"
                else "Itinerary generation failed."
            )
            errors = [ValidationIssue(code=code, field="itinerary", message=message)]

            if not retry or attempt == 3:
                break

            if code != "INVALID_OUTPUT":
                time.sleep(0.5 * 2 ** (attempt - 1))
            continue

        validation = validate_itinerary_requirements(
            plan, intent, evidence.selected_prices
        )
        errors = validation.errors + validate_time_windows(plan, intent)

        if errors:
            continue

        days, errors = check_schedule(
            plan,
            intent,
            snapshot_id=evidence.snapshot_id,
            candidates=candidates,
        )
        if errors:
            continue

        feasibility = assess_feasibility(plan, days, intent, routes, buffer_minutes)
        errors = [
            ValidationIssue(code=issue.code, field=issue.field, message=issue.message)
            for issue in feasibility.issues
            if issue.severity == "ERROR"
        ]
        if errors:
            continue

        budget = validation.budget_assessment
        # Schedule repair can introduce new transfers after initial validation.
        additions = [
            unknown("local_transport", plan.currency, f"days.{day.day - 1}.activities.{i}.transfer")
            for day, published in zip(plan.days, days, strict=True)
            for i, activity in enumerate(day.activities)
            if not activity.transfer_minutes and published["activities"][i]["transfer_minutes"]
        ]
        if additions:
            budget = reconcile_expenses(
                budget.expenses + additions, plan.currency, budget.total_budget
            )

        itinerary = publish_itinerary(
            plan,
            intent,
            days,
            budget,
            candidates,
            feasibility,
        )
        break

    return {
        "itinerary": itinerary,
        "itinerary_validation_errors": [issue.model_dump() for issue in errors],
        "llm_calls": state.get("llm_calls", 0) + attempt,
    }
