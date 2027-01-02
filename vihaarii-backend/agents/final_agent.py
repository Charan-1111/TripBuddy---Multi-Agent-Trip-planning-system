import time

from langchain_core.messages import AIMessage

from constants.agent_policies import COMMON_TRAVEL_POLICY
from constants.final_respons_policies import FINAL_RESPONSE_POLICY
from constants.search_limits import MAX_DISPLAY_FLIGHTS
from gaurdrails.evidence_validator import selection_issues
from graph import TravelState
from llm.groq import llm
from models.agent_payloads import FinalAgentData
from models.agent_types import FinalAgentResult
from models.final_response import FinalTravelDraft
from models.travel_intent import TravelIntent
from services.agent_context import build_agent_context, get_itinerary_agent_result
from services.agent_execution import build_task_id, elapsed_ms
from services.evidence_builder import current_evidence
from services.generation import Generation, OUTPUT_SECONDS
from services.response_renderer import render_response
from services.telemetry import metric, span

structured_llm = llm.with_structured_output(FinalTravelDraft, method="json_schema")


async def final_agent(state: TravelState):
    started = time.monotonic()

    services = set(state["travel_intent"].get("requested_services") or [])

    evidence = current_evidence(state)

    agent_context = build_agent_context(state=state, evidence=evidence)

    itinerary_result = get_itinerary_agent_result(state=state)

    if "itinerary" in services:
        agent_context["itinerary"] = {
            "execution_status": (
                itinerary_result.status
                if itinerary_result is not None
                else "NOT_EXECUTED"
            ),
            "available": (
                itinerary_result is not None
                and itinerary_result.status in {"SUCCESS", "PARTIAL_SUCCESS"}
                and itinerary_result.data is not None
            ),
        }

    deadline = min(
        state.get("request_deadline", float("inf")),
        time.monotonic() + OUTPUT_SECONDS,
    )
    run = Generation("output", deadline, state.get("request_id", "-"))
    draft = None

    def validate(candidate):
        return candidate, selection_issues(candidate, evidence, services)

    # Preserve provider order when there is no useful ranking decision.
    if "flight" in services and len(evidence.flights) > MAX_DISPLAY_FLIGHTS:
        payload = {
            "requested_services": sorted(services),
            "agent_outcomes": agent_context,
            "evidence": evidence.model_dump(
                mode="json",
                exclude={
                    "selected_prices",
                    "request_id",
                    "request_fingerprint",
                },
            ),
        }
        draft = await run.run(
            structured_llm,
            FinalTravelDraft,
            COMMON_TRAVEL_POLICY + FINAL_RESPONSE_POLICY,
            payload,
            validate,
            limit=2,
        )

    if run.errors:
        metric("output_fallback_total", reason=run.errors[0].code)

    with span(run.request_id, "output.render"):
        answer, issues = render_response(
            evidence, services, draft, state.get("itinerary"),
            itinerary_errors=state.get("itinerary_validation_errors"),
        )

    # Include trip details when flight selection falls back to provider order.
    if run.errors:
        intent = TravelIntent.model_validate(state["travel_intent"])
        if intent.departure_date and intent.adults:
            dates = str(intent.departure_date)
            if intent.return_date:
                dates += f" to {intent.return_date}"

            party = intent.adults + (intent.children or 0) + (intent.infants or 0)
            answer = f"Travel dates: {dates}. Group size: {party}.\n\n{answer}"

    if "flight" in services and state["travel_intent"].get("requires_live_fares"):
        answer += "\n\nLive fares are unavailable from this flight status provider."

    for issue in state.get("itinerary_validation_errors", []):
        if issue["code"] == "OVER_BUDGET":
            answer += (
                "\n\nLast proposed plan: "
                + issue["message"]
            )
            break

    # Collect generation and rendering issues
    validation_issues = [
        issue.code
        for issue in run.errors
    ] + issues

    fallback_used = bool(run.errors)

    # Construct the typed final agent payload
    final_data = FinalAgentData(
        draft=draft,
        validated_answer=answer,
        validation_issues=validation_issues,
        fallback_used=fallback_used,
    )

    # Determine execution outcome
    status = (
        "PARTIAL_SUCCESS"
        if validation_issues
        else "SUCCESS"
    )

    warnings = []

    if fallback_used:
        warnings.append(
            "Used the default ordering of validated sources."
        )

    if issues:
        warnings.append(
            "Some response selections could not be validated."
        )

    result = FinalAgentResult(
        agent_name="final_agent",
        task_id=build_task_id(run.request_id, "final_agent"),
        status=status,
        data=final_data,
        warnings=warnings,
        errors=validation_issues,
        execution_time_ms=elapsed_ms(started),
    )

    return {
        "final_agent_result": result.model_dump(mode="json"),
        "messages": [AIMessage(content=answer)],
        "validated_answer": answer,
        "final_draft": draft.model_dump(mode="json") if draft is not None else None,
        "output_attempts": run.attempts,
        "response_validation_errors": validation_issues,
        "llm_calls": state.get("llm_calls", 0) + run.attempts,
    }
