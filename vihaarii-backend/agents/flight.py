from graph import TravelState
from tools import search_flights
from models import TravelIntent, FlightSearchRequest

from langchain_core.messages import AIMessage

class FlightAgent:
    def __init__(self, http_client):
        self.http_client = http_client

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

        destination = state["destination_iata"]

        flights_data = await search_flights(
            origin_iatas= state["origin_iatas"],
            destination_iata= destination,
            http_client= self.http_client
        )
    
        return {
            "flight_results" : flights_data.model_dump(
                mode= "json"
            ),
            "messages" : [
                AIMessage(
                    content=f"Flight search: {flights_data.status}"
                    ),
            ]
        }