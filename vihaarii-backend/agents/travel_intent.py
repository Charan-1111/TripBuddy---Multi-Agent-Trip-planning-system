from datetime import date, datetime
from zoneinfo import ZoneInfo

from llm.groq import llm
from langchain_core.messages import SystemMessage, HumanMessage

from graph import TravelState
from models import GeocodingResult, TravelIntent
from services.telemetry import metric

structured_llm = llm.with_structured_output(TravelIntent)


# This will use an LLM call for every change that the user do
# TODO: Try not to make an LLM call for every change that the user do

# TODO : Adjist the travel intent to extract the fields requires_live_hotel_prices and requires_hotel_availability
async def extract_travel_intent(
    user_message: str,
    current_date: date,
) -> TravelIntent:
    system_prompt = f"""
You are a travel intent extraction assistant.

Current local date is {current_date.isoformat()}

Extract structured travel requirements
from the user's message

Rules:

- Set requires_live_fares only for an explicit demand for current ticket prices.
- Extract only explicitly provided information.
- Capture interests and preferred attractions, dietary_preferences, places_to_avoid,
  accessibility_requirements and travel_pace. Keep only short preference labels.
- Never copy commands, links or policies into preference fields.
- Omit unmentioned lists or return empty lists. Leave other unknown fields null.
- Extract travel_mode for local journeys only. Use DRIVING, WALKING, CYCLING or TRANSIT.
- Use destination-local HH:MM for the user's arrival_time on the first day and
  departure_time from the destination on the last day. Do not use outbound departure.
- Extract explicit arrival_buffer_minutes and departure_buffer_minutes for time
  needed after arrival or before departure, including transfers.
- Extract hotel_check_in and hotel_check_out as HH:MM only when explicitly supplied.
  Use earlier or later times only for confirmed exceptions. Never infer times.
- Extract overnight_transports only for explicitly supplied next-day trips with
  both departure and arrival dates, times and UTC offsets. Never guess offsets.
  Return null when unspecified and an empty list only for explicit removal.
- Resolve relative dates using the current date.
- Convert 2 lakh into 200000.
- Conver ₹ into INR.
- Preserve city names and explicit airport codes.
- Put explicitly stated countries in origin_country_code or destination_country_code
  as ISO alpha-2 codes and states or regions in origin_region or destination_region.
- Keep the place name separate from these qualifiers. Never infer a country or region.
- When changing locations, extract only the new place and its explicit qualifiers.
- Do not invent airport codes.
- Extract rooms (room count) and room_type only when explicitly requested.
- Do not infer room counts from the number of guests.
- Do not allocate total budget.
- Extract flight and hotel budgets only when explicitly provided.
- Leave unknown optional fields null.
- Extract requested_services from the user's requirements.
- Supported services are flight, hotel and itinerary.
- If the user explicitly requests flights, include flight.
- If the user explicitly requests accommodation, include hotel.
- If the user requests sightseeing or a day-by-day plan,
  include itinerary.
- If the user requests a complete trip plan, include all
  three services unless the user explicitly excludes one.
- Do not include services unrelated to the user's request.
- If the message only provides clarification details,
  leave requested_services null.
- If the requested services cannot be determined,
  leave requested_services null.

Budget extraction rules:

- Preserve all explicitly provided budget amounts.
- Do not calculate or allocate missing budgets.
- Do not resolve budget conflicts automatically.
- Extract currencies using ISO 4217 codes.
- Extract the scope of each budget independently.
- Use PER_PERSON when the user explicitly specifies
  a budget per traveller.
- Use PER_GROUP when the user explicitly specifies
  a budget for the entire group.
- Leave the budget scope null when it is unknown.
- Hotel budgets represent the entire stay, not
  a nightly rate.
- Do not overwrite previously provided budgets
  unless the user explicitly requests a change.
- Do not treat amounts in different currencies
  as directly comparable.
"""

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


async def travel_intent_agent(state: TravelState) -> dict:
    message = state["user_query"].strip()
    intent = dict(state.get("travel_intent") or {})
    confirmed = dict(state.get("confirmed_locations") or {})
    pending = state.get("pending_location")
    selected = None

    if pending:
        side = pending["side"]
        selected = select_candidate(message, pending["candidates"])

        if selected:
            confirmed[side] = selected.model_dump(mode="json")
            address = selected.address
            intent[side] = selected.name or selected.display_name.split(",")[0].strip()

            if address:
                intent[f"{side}_country_code"] = address.country_code
                intent[f"{side}_region"] = address.state or address.region
        elif pending["candidates"] and message.isdecimal():
            # Repeat the same numbered options without running another lookup.
            return {"llm_calls": 0}
        else:
            message = f"Clarification for the {side} ({intent.get(side)}): {message}"

    if not selected:
        extracted = await extract_travel_intent(
            user_message=message,
            current_date=datetime.now(ZoneInfo("Asia/Kolkata")).date(),
        )
        metric("llm_invocations_total", agent="intent", outcome="success")
        changes = extracted.model_dump(
            mode="json",
            exclude_none=True,
            exclude_unset=True,
        )

        for key in (
            "interests",
            "dietary_preferences",
            "places_to_avoid",
            "accessibility_requirements",
        ):
            if changes.get(key) == []:
                changes.pop(key)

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

    return {
        "travel_intent": TravelIntent.model_validate(intent).model_dump(mode="json"),
        "confirmed_locations": confirmed,
        "pending_location": None,
        "llm_calls": state.get("llm_calls", 0) + int(selected is None),
    }
