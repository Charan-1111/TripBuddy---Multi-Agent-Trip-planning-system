import uuid
from langchain_core.messages import HumanMessage

async def run_travel_agent(
        travel_graph,
        user_input: str,
        latitude: float | None = None,
        longitude: float | None = None,
        thread_id: str | None = None
):
    if not thread_id:
        thread_id = f"user_{uuid.uuid4().hex}"

    
    config = {
        "configurable" : {
            "thread_id" : thread_id
        }
    }

    graph_input = {
        "messages" : [
            HumanMessage(content= user_input)
        ],
        "user_query" : user_input,
        "flight_results": None,
        "hotel_results": None,
        "itinerary": None,
        "travel_evidence": None,
        "itinerary_validation_errors": [],
        "response_validation_errors": [],

        "missing_fields": [],
        "clarification_required": False,
        "clarification_message": None,

        "origin_iatas": [],
        "destination_iata": None,

        "llm_calls": 0
    }

    if latitude is not None and longitude is not None:
        graph_input["latitude"] = latitude
        graph_input["longitude"] = longitude

    result = await travel_graph.ainvoke(
        graph_input,
        config= config
    )

    return {
        "thread_id": thread_id,
        "answer": result["messages"][-1].content,

        "travel_intent": result.get(
            "travel_intent"
        ),

        "clarification_required": result.get(
            "clarification_required",
            False
        ),

        "missing_fields": result.get(
            "missing_fields",
            []
        ),

        "flight_results": result.get(
            "flight_results",
            {}
        ),

        "hotel_results": result.get(
            "hotel_results",
            {}
        ),

        "itinerary": result.get("itinerary"),
        "itinerary_validation_errors": result.get("itinerary_validation_errors", []),

        "llm_calls": result.get(
            "llm_calls",
            0
        )
    }