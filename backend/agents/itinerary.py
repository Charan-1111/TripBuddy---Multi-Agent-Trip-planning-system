import json
from graph import TravelState
from llm.groq import llm
from langchain_core.messages import (
    SystemMessage,
    HumanMessage
)

from models import TripItinerary

structured_llm = llm.with_structured_output(
    TripItinerary,
    method="json_schema",
)

def itinerary_agent(state : TravelState):
    print("Itinerary agent call")
    intent_json= json.dumps(
        state["travel_intent"],
        indent= 2,
        ensure_ascii= False
    )

    prompt = f"""
Create a complete travel itinerary.

Validated travel requirements:
{intent_json}

Latest user message:
{state["user_query"]}

Flight search:
{state["flight_results"]}

Hotel search:
{state["hotel_results"]}

Rules:

- Follow the validated travel requirements.
- Respect the travel dates.
- Respect the number of travellers.
- Respect explicit budget limits.
- Never invent flight availability.
- Never invent hotel availability.
- Clearly distinguish estimates from verified prices.
- Do not trat current flight status as future availability. 
"""
    last_error = None
    for attempt in range(3):
        try:
            itinerary = structured_llm.invoke([
                SystemMessage(
                    content= (
                        "You are an expert travel planner. "
                        "Emit arguments that exactly match the provided tool schema "
                        "and contain only valid JSON."
                    )
                ),
                HumanMessage(content= prompt)
            ])
            break
        except Exception as exc:
            last_error = exc
    else:
        raise RuntimeError(
            "Unable to generate a valid itinerary after 3 attempts"
        ) from last_error

    return {
        "itinerary" : itinerary.model_dump(),
        "llm_calls" : state.get("llm_calls", 0) + 1
    }