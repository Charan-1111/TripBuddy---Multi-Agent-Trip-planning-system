from langchain_core.messages import AIMessage

from graph import TravelState
from gaurdrails.date_validator import MAX_ITINERARY_DAYS

QUESTIONS = {
    "origin" : "Which city will you be travelling from?",
    "destination" : "Where would you like to travel?",
    "departure_date" : "When are you planning to depart?",
    "return_date" : "When would you like to return?",
    "trip_type" : "Is this one-way or round trip?",
    "adults" : "How many adults will be travelling?",
    "currency" : "Which currency is your budget in?",
    "invalid_departure_date" : "Please provide a future departure date.",
    "invalid_return_date" : "Please provide a return date on or after the departure.",
    "conflicting_trip_type" : "You mentioned one-way and a return date. Which should I use?",
    "origin_airport" : "Which departure airport would you prefer?",
    "destination_airport" : "Which destination airport would you prefer?",
    "requested_services": (
        "Would you like flights, hotels, an itinerary, "
        "or a complete trip plan?"
        ),
    "invalid_hotel_dates": (
        "Please provide a checkout date after "
        "your check-in date."
        ),
    "invalid_currency" : (
        "Please provide a valid currency code, "
        "such as INR, USD, EUR or JPY"
    ),
    "total_budget_scope" : (
        "Is your total budget per person "
        "or for the entire group?"
    ),
    "flight_budget_scope" : (
        "Is your flight budget per person "
        "or for the entire group?"
    ),
    "hotel_budget_scope" : (
        "Is your hotel budget per person "
        "or for the entire group?"
    ),
    "flight_budget_exceeds_total" : (
        "Your flight budget exceeds your total trip "
        "budget. Which budget would you like to revise?"
    ),
    "hotel_budget_exceeds_total" : (
        "Your hotel budget exceeds your total trip "
        "budget. Which budget would you like to revise?"
    ),
    "allocated_budget_exceeds_total": (
        "Your combined flight and hotel budgets "
        "exceed your total trip budget. Would you "
        "like to increase your total budget or "
        "revise the individual budgets?"
    ),
    "itinerary_duration_exceeded": (
        f"I can plan up to {MAX_ITINERARY_DAYS} days at a time. "
        "Which date range would you like me to plan first?"
    ),
}

def clarification_agent(
        state : TravelState
) -> dict:
    missing_fieds = state.get("missing_fields", [])

    questions = [
        QUESTIONS[field]
        for field in missing_fieds
        if field in QUESTIONS
    ]

    if len(questions) == 1:
        message = questions[0]
    else:
        message = (
            "I need a few more details to plan your trip.\n\n"
            + "\n".join(
                f"{index}. {question}"
                for index, question in enumerate(
                    questions,
                    start=1
                )
            )
        )

    return {
        "messages" : [
            AIMessage(content= message)
        ],
        "clarification_message" : message,
        "clarification_required" : True
    }