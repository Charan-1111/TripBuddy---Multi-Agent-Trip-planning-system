from langchain_core.messages import AIMessage

from graph import TravelState
from gaurdrails.date_validator import MAX_ITINERARY_DAYS
from constants import QUESTIONS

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