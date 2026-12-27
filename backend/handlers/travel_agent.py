import logging

from fastapi import APIRouter, HTTPException, Request

from logic import run_travel_agent
from models import TravelRequest, TravelResponse

travel_agent = APIRouter()
logger = logging.getLogger(__name__)


@travel_agent.post("/api/travel", response_model=TravelResponse)
async def travel_planner(
    request_data: TravelRequest,
    request: Request
) -> TravelResponse:
    try:
        user = request.scope.get("user")
        principal = user.identity if user and user.is_authenticated else None
        result = await run_travel_agent(
            travel_graph=request.app.state.travel_graph,
            user_input=request_data.message,
            latitude=request_data.latitude,
            longitude=request_data.longitude,
            principal=principal,
            thread_id=request_data.thread_id
        )
        return TravelResponse.model_validate(result)
    except TimeoutError:
        raise HTTPException(status_code=504, detail="Travel planning timed out.") from None
    except Exception as exc:
        logger.error("Travel planning failed (%s)", type(exc).__name__)
        raise HTTPException(status_code=500, detail="Unable to generate travel plan.") from None
