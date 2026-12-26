from datetime import date, datetime
from zoneinfo import ZoneInfo
from llm.groq import llm
from langchain_core.messages import (
    SystemMessage,
    HumanMessage
)
from graph import TravelState
from models.travel_intent import TravelIntent

structured_llm = llm.with_structured_output(
    TravelIntent
)

# This will use an LLM call for every change that the user do
# TODO: Try not to make an LLM call for every change that the user do
async def extract_travel_intent(
        user_message : str,
        current_date : date
) -> TravelIntent:
    system_prompt = f"""
You are a travel intent extraction assistant.

Current local date is {current_date.isoformat()}

Extract structured travel requirements
from the user's message

Rules:

- Extract only explicitly provided information.
- Resolve relative dates using the current date.
- Convert 2 lakh into 200000.
- Conver ₹ into INR.
- Preserve city names and explicit airport codes.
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

    return await structured_llm.ainvoke([
        SystemMessage(content=system_prompt),
        HumanMessage(content= user_message)
    ])



async def travel_intent_agent(
        state : TravelState
) -> dict:
    user_message = state["user_query"]

    current_date = datetime.now(ZoneInfo("Asia/Kolkata")).date()

    extracted_intent = await extract_travel_intent(
        user_message= user_message,
        current_date= current_date
    )

    previous_intent = state.get(
        "travel_intent",
        {}
    )

    new_values = extracted_intent.model_dump(
        mode="json",
        exclude_none= True
    )

    merged_values = {
        **previous_intent,
        **new_values
    }

    validated_intent = TravelIntent.model_validate(
        merged_values
    )

    return {
        "travel_intent" : validated_intent.model_dump(
            mode= "json"
        ),
        "llm_calls" : state.get("llm_calls", 0) + 1
    }