from graph import TravelState
from models import TravelIntent

from tools import tavily_search

from langchain_core.messages import AIMessage

def hotel_agent(state: TravelState):
    intent = TravelIntent.model_validate(
        state["travel_intent"]
    )

    query = (
        f"Hotels in {intent.destination}"
        f"for {intent.adults} adults"
        f"from {intent.departure_date}"
    )

    if intent.return_date:
        query += f"until {intent.return_date} "

    if intent.travel_style:
        query += f"{intent.travel_style} accommodation"

    if intent.hotel_budget is not None:
        query += (
            f"within {intent.hotel_budget}"
            f"{intent.currency} total stay budget"
        )

    hotels_data = tavily_search(query= query)

    return {
        "hotel_results" : hotels_data.model_dump(
            mode = "json"
        ),
        "messages" : [
            AIMessage(
                content=f"Hotel search: {hotels_data.status}"
            )
        ]
    }


"""
    Tavily results should be informational
    until we integrate actual hotel inventory and pricing
"""
