from datetime import date
from llm.groq import llm
from langchain_core.messages import (
    SystemMessage,
    HumanMessage
)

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