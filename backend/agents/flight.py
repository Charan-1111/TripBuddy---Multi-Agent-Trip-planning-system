from graph import TravelState
from tools import search_flights
from models import TravelIntent

from langchain_core.messages import AIMessage

def flight_agent(state : TravelState):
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

    # above is for the future 
    origin= state["origin_iatas"][0]
    destination= state["destination_iata"]

    query = f"from {origin} to {destination}"
    flights_data= search_flights(
        query,
        origin_iats= state["origin_iatas"],
        destination_iata= destination
    )

    return {
        "flight_results" : flights_data,
        "messages" : [
            AIMessage(content="Flight data retrieved successfully."),
        ]
    }