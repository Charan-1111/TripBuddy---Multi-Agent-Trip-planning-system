import asyncio
import re
import time
import uuid

from langchain_core.messages import HumanMessage

from models.responses import TravelResponse

REQUEST_SECONDS = 65


async def run_travel_agent(
    travel_graph,
    user_input: str,
    latitude: float | None = None,
    longitude: float | None = None,
    thread_id: str | None = None,
    principal: str | None = None,
):
    thread_id = thread_id or f"user_{uuid.uuid4().hex}"
    if principal:
        checkpoint = f"authenticated:{len(principal)}:{principal}:{thread_id}"
    elif re.fullmatch(r"user_[a-f0-9]{32}", thread_id):
        # Existing server-issued conversation IDs predate authenticated namespaces.
        checkpoint = thread_id
    else:
        checkpoint = f"anonymous:{thread_id}"
    config = {"configurable": {"thread_id": checkpoint}}
    deadline = time.monotonic() + REQUEST_SECONDS
    graph_input = {
        "messages": [HumanMessage(content=user_input)],
        "user_query": user_input,
        "request_id": uuid.uuid4().hex,
        "public_thread_id": thread_id,
        "request_deadline": deadline - 1,
        "latitude": latitude,
        "longitude": longitude,
        "flight_results": None,
        "hotel_results": None,
        "itinerary": None,
        "travel_evidence": None,
        "hotel_agent_result": None,
        "flight_agent_result": None,
        "itinerary_agent_result": None,
        "intent_agent_result": None,
        "clarification_agent_result": None,
        "final_agent_result": None,
        "itinerary_validation_errors": [],
        "response_validation_errors": [],
        "itinerary_deadline": None,
        "itinerary_retry_at": None,
        "final_draft": None,
        "validated_answer": None,
        "planning_status": None,
        "public_response": None,
        "missing_fields": [],
        "clarification_required": False,
        "clarification_message": None,
        "origin_iatas": [],
        "destination_iata": None,
        "llm_calls": 0,
        "hotel_attempts": 0,
        "flight_attempts": 0,
        "itinerary_attempts": 0,
        "output_attempts": 0,
    }
    async with asyncio.timeout(REQUEST_SECONDS):
        result = await travel_graph.ainvoke(graph_input, config=config)
    if result.get("request_id") != graph_input["request_id"]:
        raise ValueError("Mismatched planning request.")
    return TravelResponse.model_validate(result["public_response"]).model_dump(mode="json")
