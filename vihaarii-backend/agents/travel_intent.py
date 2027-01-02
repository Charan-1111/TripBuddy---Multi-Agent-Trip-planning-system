import time
from datetime import date, datetime
from zoneinfo import ZoneInfo

from langchain_core.messages import HumanMessage, SystemMessage

from constants.intent_policies import INTENT_EXTRACTION_POLICY
from graph import TravelState
from llm.groq import llm
from models import GeocodingResult, TravelIntent
from models.agent_types import IntentAgentResult
from services.agent_execution import build_task_id, elapsed_ms
from services.telemetry import metric

structured_llm = llm.with_structured_output(TravelIntent)


async def extract_travel_intent(
    user_message: str,
    current_date: date,
) -> TravelIntent:
    system_prompt = INTENT_EXTRACTION_POLICY.format(current_date=current_date.isoformat())

    return await structured_llm.ainvoke(
        [
            SystemMessage(content=system_prompt),
            HumanMessage(content=user_message),
        ]
    )


def select_candidate(message: str, candidates: list[dict]) -> GeocodingResult | None:
    reply = message.strip().casefold()

    if reply.isdecimal():
        if len(reply) == 1 and 1 <= int(reply) <= len(candidates):
            return GeocodingResult.model_validate(candidates[int(reply) - 1])
        return None

    reply = reply.removeprefix("the one in ").removeprefix("in ")
    matches = []

    for item in candidates:
        candidate = GeocodingResult.model_validate(item)
        if reply in candidate.labels():
            matches.append(candidate)

    return matches[0] if len(matches) == 1 else None


def merge_intent_changes(intent: dict, confirmed: dict, extracted: TravelIntent) -> None:
    """Apply explicit changes to the turn-local copies of intent and confirmations."""
    changes = extracted.model_dump(
        mode="json",
        exclude_none=True,
        exclude_unset=True,
    )

    # Empty preference lists are common on follow-up turns.
    for key in (
        "interests",
        "dietary_preferences",
        "places_to_avoid",
        "accessibility_requirements",
    ):
        if changes.get(key) == []:
            changes.pop(key)

    # A changed location invalidates its old qualifiers and confirmation.
    for side in ("origin", "destination"):
        qualifiers = (f"{side}_country_code", f"{side}_region")

        if side in changes and changes[side] != intent.get(side):
            for key in qualifiers:
                intent.pop(key, None)

        if any(
            key in changes and changes[key] != intent.get(key)
            for key in (side, *qualifiers)
        ):
            confirmed.pop(side, None)

    # Timing constraints belong to the original route and dates.
    route_fields = ("origin", "destination", "departure_date", "return_date")
    if any(key in changes and changes[key] != intent.get(key) for key in route_fields):
        for key in (
            "overnight_transports",
            "arrival_time",
            "departure_time",
            "arrival_buffer_minutes",
            "departure_buffer_minutes",
            "hotel_check_in",
            "hotel_check_out",
        ):
            intent.pop(key, None)

    intent.update(changes)


async def travel_intent_agent(state: TravelState) -> dict:
    started = time.monotonic()

    message = state["user_query"].strip()

    intent = dict(state.get("travel_intent") or {})

    confirmed = dict(state.get("confirmed_locations") or {})

    pending = state.get("pending_location")

    needs_extraction = True
    
    llm_calls = 0

    if pending:
        side = pending["side"]
        selected = select_candidate(message, pending["candidates"])

        if selected:
            needs_extraction = False
            pending = None
            confirmed[side] = selected.model_dump(mode="json")
            address = selected.address
            intent[side] = selected.name or selected.display_name.split(",")[0].strip()

            if address:
                intent[f"{side}_country_code"] = address.country_code
                intent[f"{side}_region"] = address.state or address.region
        elif pending["candidates"] and message.isdecimal():
            # Repeat the same numbered options without running another lookup.
            needs_extraction = False
        else:
            pending = None
            message = f"Clarification for the {side} ({intent.get(side)}): {message}"

    if needs_extraction:
        extracted = await extract_travel_intent(
            user_message=message,
            current_date=datetime.now(ZoneInfo("Asia/Kolkata")).date(),
        )
        metric("llm_invocations_total", agent="intent", outcome="success")
        merge_intent_changes(intent, confirmed, extracted)
        llm_calls = 1

    # Numbered replies also produce a result, even when the choices must be repeated.
    current_intent = TravelIntent.model_validate(intent)
    result = IntentAgentResult(
        agent_name="travel_intent",
        task_id=build_task_id(state.get("request_id", "-"), "travel_intent"),
        status="SUCCESS",
        data=current_intent,
        execution_time_ms=elapsed_ms(started),
    )

    return {
        "intent_agent_result": result.model_dump(mode="json"),
        "travel_intent": current_intent.model_dump(mode="json"),
        "confirmed_locations": confirmed,
        "pending_location": pending,
        "llm_calls": state.get("llm_calls", 0) + llm_calls,
    }
