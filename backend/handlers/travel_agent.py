import logging

from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import JSONResponse
from logic import run_travel_agent
from tools import extract_destination_from_query, search_flights

from models import TravelRequest, TravelResponse

from logic import find_nearby_airports
from utils.forward_geocoding import get_geolocation_for_provided_place


travel_agent = APIRouter()
logger = logging.getLogger(__name__)

@travel_agent.post("/api/travel", response_model= TravelResponse)
async def travel_planner(request_data: TravelRequest, request : Request) -> TravelResponse:
    try:
        user_message = request_data.message.strip()

        if not user_message:
            return JSONResponse(
                status_code= 400,
                content = {
                    "success" : False,
                    "error" : "Message cannot be empty"
                }
            )

        logger.debug(
            "Origin geolocation: %s, %s",
            request_data.latitude,
            request_data.longitude,
        )

        nearest_aiports = find_nearby_airports((request_data.latitude, request_data.longitude), request.app.state.airports)

        origin_iatas = [
            airport.iata_code
            for airport, _distance in nearest_aiports
        ]

        logger.debug("Origin airports: %s", origin_iatas)

        destination_iata = None
        destination = extract_destination_from_query(user_message)
        logger.debug("Destination: %s", destination)
        if destination:
            destination_coordinates = await get_geolocation_for_provided_place(
                request.app.state.http_client,
                destination,
            )
            logger.debug("Destination coordinates: %s", destination_coordinates)
            if destination_coordinates:
                nearest_destination_airports = find_nearby_airports(
                    destination_coordinates,
                    request.app.state.airports,
                    limit=1,
                    max_radius= 150,
                )
                if nearest_destination_airports:
                    destination_iata = nearest_destination_airports[0][0].iata_code

        logger.debug("Destination IATA: %s", destination_iata)

        result = await run_travel_agent(
            request.app.state.travel_graph,
            user_input= user_message,
            nearest_aiports= origin_iatas,
            thread_id= request_data.thread_id,
            destination_iata=destination_iata,
        )

        return TravelResponse(
            success= True,
            **result,
        )
    except Exception as e:
        logger.exception("Unable to generate travel plan: %s", e)

        raise HTTPException(
            status_code=500,
            detail="Unable to generate travel plan",
        )


@travel_agent.post("/get/flights")
async def get_flights(request : Request):
    data = await request.json()

    return find_nearby_airports((data["latitude"], data["longitude"]), request.app.state.airports)