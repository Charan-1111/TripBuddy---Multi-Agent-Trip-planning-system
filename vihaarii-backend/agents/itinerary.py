import asyncio
import logging
import os
import time

from constants.agent_policies import COMMON_TRAVEL_POLICY
from constants.itinerary_policies import ITINERARY_POLICY
from gaurdrails.feasibility_validator import assess_feasibility, validate_time_windows
from gaurdrails.itinerary_validator import validate_itinerary_requirements
from graph import TravelState
from llm.groq import llm
from models import TravelIntent, TripItinerary
from models.expense import BudgetAssessment
from models.feasibility import FeasibilityAssessment
from models.travels import PublishedItinerary, ValidationIssue
from services.evidence_builder import current_evidence
from services.expense_reconciliation import assess_budget
from services.generation import Generation, ITINERARY_SECONDS
from services.schedule_evidence import check_schedule
from services.retry_policy import MAX_ITINERARY_ATTEMPTS
from services.telemetry import metric, record_itinerary_attempt
from tools.attraction_tool import research_attractions
from tools.routing_tool import RouteCache
from utils.flight_constraints import get_flight_constraints
from models.agent_types import ItineraryAgentResult
from services.agent_execution import (
    build_task_id,
    elapsed_ms,
)
from services.agent_context import build_agent_context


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


async def itinerary_agent(state: TravelState, *, graph_recovery: bool = False):
    started = time.monotonic()
    deadline = min(
        state.get("request_deadline", float("inf")),
        state.get("itinerary_deadline") or started + ITINERARY_SECONDS,
    )
    previous = state.get("itinerary_attempts", 0)
    run = Generation(
        "itinerary", deadline, state.get("request_id", "-"),
        attempts=previous, graph_recovery=graph_recovery,
    )
    itinerary = None
    try:
        async with asyncio.timeout(deadline - time.monotonic()):
            retry_at = state.get("itinerary_retry_at")
            if retry_at:
                await asyncio.sleep(max(0, retry_at - time.monotonic()))
            itinerary = await generate_itinerary(state, run)
    except TimeoutError:
        run.fail("DEADLINE_EXCEEDED")
    except Exception as exc:
        logging.getLogger(__name__).error(
            "Planning failed request=%s type=%s", run.request_id, type(exc).__name__
        )
        run.fail("INTERNAL_VALIDATION_ERROR")

    # The outer stage timeout can interrupt Generation before it emits its event.
    if run.attempt_started is not None and run.errors:
        record_itinerary_attempt(
            run.request_id, run.attempts, run.errors[0].code, elapsed_ms(run.attempt_started), False
        )

    metric(
        "itinerary_generation_duration_seconds",
        time.monotonic() - started,
        outcome="success" if itinerary else "failed",
    )

    errors = [
        issue.code
        for issue in run.errors
    ]

    published_itinerary = (
        PublishedItinerary.model_validate(itinerary)
        if itinerary is not None
        else None
    )

    if published_itinerary is None and not errors:
        errors.append("ITINERARY_GENERATION_FAILED")

    result = ItineraryAgentResult(
        agent_name= "itinerary_agent",
        task_id= build_task_id(
            request_id=run.request_id,
            agent_name= "itinerary_agent"
        ),
        status= (
            "SUCCESS"
            if published_itinerary is not None
            else "FAILED"
        ),
        data= published_itinerary,
        errors= errors,
        execution_time_ms=elapsed_ms(started) + (
            state.get("itinerary_agent_result") or {}
        ).get("execution_time_ms", 0),
        retryable=run.retry_at is not None,
    )

    return {
        "itinerary_agent_result" : result.model_dump(mode= "json"),
        "itinerary" : (
            published_itinerary.model_dump(mode= "json")
            if published_itinerary is not None
            else None
        ),
        "itinerary_attempts": run.attempts,
        "itinerary_deadline": deadline,
        "itinerary_retry_at": run.retry_at,
        "itinerary_validation_errors" : [
            issue.model_dump()
            for issue in run.errors[:10]
        ],
        "llm_calls" : (
            state.get("llm_calls", 0) + (run.attempts - previous)
        ),
    }


async def generate_itinerary(state: TravelState, run: Generation):
    intent = TravelIntent.model_validate(state["travel_intent"])

    evidence = current_evidence(state)

    if run.deadline <= time.monotonic():
        run.fail("DEADLINE_EXCEEDED")
        return None
    candidates = await asyncio.to_thread(research_attractions, intent, evidence.snapshot_id)
    mode = intent.travel_mode or "DRIVING"
    routes = RouteCache(mode, evidence.snapshot_id)
    configured_buffer = os.getenv("ROUTE_BUFFER_MINUTES", "0")
    if not configured_buffer.isdecimal() or len(configured_buffer) > 4:
        configured_buffer = "0"
    buffer_minutes = min(int(configured_buffer), 1440)

    summary = evidence.planning_summary()

    summary["agent_outcomes"] = build_agent_context(
        state= state,
        evidence= evidence
    )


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
    policy = "\n".join([COMMON_TRAVEL_POLICY, ITINERARY_POLICY, *constraints])

    def validate(plan: TripItinerary):
        validation = validate_itinerary_requirements(
            plan, intent, evidence.selected_prices
        )
        errors = validation.errors + validate_time_windows(plan, intent)

        if errors:
            return None, errors

        days, errors = check_schedule(
            plan,
            intent,
            snapshot_id=evidence.snapshot_id,
            candidates=candidates,
        )
        if errors:
            return None, errors

        feasibility = assess_feasibility(plan, days, intent, routes, buffer_minutes)
        errors = [
            ValidationIssue(code=issue.code, field=issue.field, message=issue.message)
            for issue in feasibility.issues
            if issue.severity == "ERROR"
        ]
        if errors:
            return None, errors

        budget = validation.budget_assessment
        # Reflect route repairs in the same ledger order used by the public check.
        repaired = False
        for day, published in zip(plan.days, days, strict=True):
            for activity, record in zip(day.activities, published["activities"], strict=True):
                if record["transfer_minutes"] != activity.transfer_minutes:
                    activity.transfer_minutes = record["transfer_minutes"]
                    repaired = True
        if repaired:
            budget = assess_budget(plan, intent, evidence.selected_prices)

        itinerary = publish_itinerary(
            plan,
            intent,
            days,
            budget,
            candidates,
            feasibility,
        )
        return itinerary, []

    return await run.run(
        structured_llm, TripItinerary, policy, payload, validate, limit=MAX_ITINERARY_ATTEMPTS
    )
