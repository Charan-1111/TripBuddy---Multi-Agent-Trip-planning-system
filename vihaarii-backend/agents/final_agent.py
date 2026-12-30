import time

from langchain_core.messages import AIMessage

from constants.agent_policies import COMMON_TRAVEL_POLICY
from constants.final_respons_policies import FINAL_RESPONSE_POLICY
from gaurdrails.evidence_validator import selection_issues
from graph import TravelState
from llm.groq import llm
from models.final_response import FinalTravelDraft
from models.travel_intent import TravelIntent
from services.evidence_builder import current_evidence
from services.generation import Generation, OUTPUT_SECONDS
from services.response_renderer import render_response
from services.telemetry import metric, span

structured_llm = llm.with_structured_output(FinalTravelDraft, method="json_schema")


async def final_agent(state: TravelState):
    services = set(state["travel_intent"].get("requested_services") or [])
    evidence = current_evidence(state)
    deadline = min(
        state.get("request_deadline", float("inf")), time.monotonic() + OUTPUT_SECONDS
    )
    run = Generation("output", deadline, state.get("request_id", "-"))
    draft = None

    def validate(candidate):
        return candidate, selection_issues(candidate, evidence, services)

    # Preserve provider order when there is no useful ranking decision.
    if "flight" in services and len(evidence.flights) > 3:
        payload = {
            "requested_services": sorted(services),
            "evidence": evidence.model_dump(
                mode="json", exclude={"selected_prices", "request_id", "request_fingerprint"}
            ),
        }
        draft = await run.run(
            structured_llm, FinalTravelDraft, COMMON_TRAVEL_POLICY + FINAL_RESPONSE_POLICY,
            payload, validate, limit=2,
        )

    if run.errors:
        metric("output_fallback_total", reason=run.errors[0].code)
    with span(run.request_id, "output.render"):
        answer, issues = render_response(evidence, services, draft, state.get("itinerary"))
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
            answer += "\n\nLast proposed plan: " + issue["message"]
            break

    return {
        "messages": [AIMessage(content=answer)],
        "validated_answer": answer,
        "final_draft": draft.model_dump() if draft else None,
        "output_attempts": run.attempts,
        "response_validation_errors": [issue.code for issue in run.errors] + issues,
        "llm_calls": state.get("llm_calls", 0) + run.attempts,
    }
