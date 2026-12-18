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
- Do not allocate total budget.
- Extract flight and hotel budgets only when explicitly provided.
- Leave unknown optional fields null.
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