import json
from graph import TravelState
from llm.groq import llm
from langchain_core.messages import (
    SystemMessage,
    HumanMessage
)


def final_agent(state : TravelState):
    print("Final Agent call")
    itinerary_json = json.dumps(
        state["itinerary"],
        indent=2,
        ensure_ascii=False,
    )

    intent_json= json.dumps(
        state["travel_intent"],
        indent= 2,
        ensure_ascii= False
    )

    final_prompt = f"""
Generate the final travel response for the user

Validated travel requirements:
{intent_json}

User Request:
{state["user_query"]}

Flights:
{state["flight_results"] or "Not available"}

Hotels:
{state["hotel_results"] or "Not available"}

Itinerary:
{itinerary_json}

Rules:
- Generate sections only for requested_services
  in the validated travel requirements.
- Do not generate flight information unless required.
- Do not generate hotel suggesions unless required.
- Do not generate an itinerary unless requierd.
- Never invent missing agent results.
- Clearly distinguish estimated information
  from verified information.
- Explain if a requested service returned no results.
- Do not treat current flight status as future availability.
- Keep response clear, practical and well structured.
"""

    response = llm.invoke([
        SystemMessage(content= "You are a profession AI travel booking assistant."),
        HumanMessage(content= final_prompt)
    ])

    return {
        "messages" : [response],
        "llm_calls" : state.get("llm_calls", 0) + 1
    }

# NEED TO CHECK THIS