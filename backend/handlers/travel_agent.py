import logging

from fastapi import (
    APIRouter,
    Request,
    HTTPException
)

from logic import run_travel_agent
from models import TravelRequest, TravelResponse

travel_agent = APIRouter()
logger = logging.getLogger(__name__)

@travel_agent.post("/api/travel", response_model= TravelResponse)
async def travel_planner(
    request_data : TravelRequest,
    request : Request
) -> TravelResponse:
    try:
        result = await run_travel_agent(
            travel_graph= request.app.state.travel_graph,
            user_input= request_data.message,
            latitude= request_data.latitude,
            longitude= request_data.longitude,
            thread_id= request_data.thread_id
        )


        return TravelResponse(
            success= True,
            **result
        )
    except Exception as e:
        logger.exception("Unable to generate travel plan")
        raise HTTPException(
            status_code= 500,
            detail= "Unable to generate travel plan."
        )