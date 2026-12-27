from graph import TravelState
from models import TravelIntent
from tools import tavily_search

from langchain_core.messages import AIMessage


def build_hotel_query(intent: TravelIntent) -> str:
    parts = [f"Hotels in {intent.destination}"]
    guests = []

    for count, singular, plural in (
        (intent.adults, "adult", "adults"),
        (intent.children, "child", "children"),
        (intent.infants, "infant", "infants"),
    ):
        if count:
            guests.append(f"{count} {singular if count == 1 else plural}")

    if guests:
        parts.append("for " + ", ".join(guests))

    if intent.rooms:
        unit = "room" if intent.rooms == 1 else "rooms"
        parts.append(f"in {intent.rooms} {unit}")

    if intent.room_type:
        parts.append(f"room type: {intent.room_type}")

    if intent.departure_date:
        parts.append(f"from {intent.departure_date}")

    if intent.return_date:
        parts.append(f"until {intent.return_date}")

    if intent.travel_style:
        parts.append(f"{intent.travel_style.lower()} accommodation")

    if intent.hotel_budget is not None:
        scope = (
            "per person"
            if intent.hotel_budget_scope == "PER_PERSON"
            else "for the group"
        )
        parts.append(
            f"within {intent.hotel_budget} {intent.currency} {scope} for the stay"
        )

    return " ".join(" ".join(parts).split())


def hotel_agent(state: TravelState):
    intent = TravelIntent.model_validate(state["travel_intent"])
    hotels_data = tavily_search(query=build_hotel_query(intent))

    return {
        "hotel_results": hotels_data.model_dump(mode="json"),
        "messages": [AIMessage(content=f"Hotel search: {hotels_data.status}")],
    }


"""
    Tavily results should be informational
    until we integrate actual hotel inventory and pricing
"""
