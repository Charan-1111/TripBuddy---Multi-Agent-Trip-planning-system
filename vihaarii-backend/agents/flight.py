import time

from graph import TravelState
from tools import search_flights
from models import TravelIntent
from models.agent_types import FlightAgentResult

from services.agent_execution import (
    build_task_id,
    elapsed_ms,
    has_retryable_error,
    map_provider_status,
)

from services.telemetry import record_search_attempt

from langchain_core.messages import AIMessage


# TODO
"""
TODO:
Important flight-specific dependency
Your services/location_resolver.py can create a failed flight provider result before the flight agent executes.

When you migrate that path, represent the flight agent as SKIPPED with a location-resolution reason, and preserve the underlying geocoding failure for your existing routing and evidence behavior.

The flight agent itself never ran in that situation.
"""

class FlightAgent:
    def __init__(self, http_client):
        self.http_client = http_client

    async def execute_flight_search(self, state : TravelState) -> FlightAgentResult:
        started = time.monotonic()

        agent_name = "flight_agent"
        task_id = build_task_id(
            request_id= state["request_id"],
            agent_name= agent_name
        )

        intent = TravelIntent.model_validate(
            state["travel_intent"]
        )

        flights_data = await search_flights(
            origin_iatas=state["origin_iatas"],
            destination_iata=state["destination_iata"],
            http_client=self.http_client,
        )

        status = map_provider_status(
            flights_data.status
        )

        warnings = []

        errors = [
            error.code
            for error in flights_data.errors
        ]

        if flights_data.results:
            if not flights_data.capabilities.live_fares:
                warnings.append(
                    "Live flight fares are unavailable."
                )

                if intent.requires_live_fares:
                    status = "PARTIAL_SUCCESS"

        if flights_data.status == "PARTIAL_SUCCESS":
            warnings.append(
                "Some flights records could not be processed."
            )

        if status == "FAILED" and not errors:
            errors.append("FLIGHT_SEARCH_FAILED")


        return FlightAgentResult(
            agent_name= agent_name,
            task_id= task_id,
            status= status,
            data= flights_data,
            warnings= warnings,
            errors= errors,
            execution_time_ms= elapsed_ms(started),
            retryable= (
                status == "FAILED"
                and has_retryable_error(flights_data.errors)
            )
        )

    async def flight_agent(self, state : TravelState):
        # intent = TravelIntent.model_validate(
        #     state["travel_intent"]
        # )
    
        # flights_data = search_flights(
        #     origin_iats= state["origin_iatas"],
        #     destination_iata= state["destination_iata"],
        #     departure_date= intent.departure_date,
        #     return_date= intent.return_date,
        #     adults= intent.adults,
        #     children= intent.children,
        #     infants= intent.infants,
        #     cabin_class= intent.cabin_class,
        #     currency= intent.currency,
        #     non_stop= intent.non_stop or False
        # )

        # Above code is for future

        result = await self.execute_flight_search(state)

        attempts = state.get("flight_attempts", 0) + 1
        
        record_search_attempt(state["request_id"], result, attempts)
        
        if attempts > 1:
            result.execution_time_ms += state["flight_agent_result"]["execution_time_ms"]

        return {
            "flight_agent_result" : result.model_dump(mode= "json"),
            "flight_results" : (
                result.data.model_dump(mode= "json")
                if result.data is not None
                else None
            ),
            "flight_attempts": attempts,
            "messages" : [
                AIMessage(
                    content= f"Flight search: {result.status}"
                )
            ]
        }
