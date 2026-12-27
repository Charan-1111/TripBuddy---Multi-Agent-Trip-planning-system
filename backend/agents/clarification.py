import re
from langchain_core.messages import AIMessage

from graph import TravelState
from constants import QUESTIONS

def place_label(value: str) -> str:
    plain = re.sub(r"(?i)(?:https?://|www\.)\S+", "", value)
    return " ".join(re.sub(r"[^\w ,.'’()-]", " ", plain).split())[:160]


def clarification_agent(
        state : TravelState
) -> dict:
    missing_fields = state.get("missing_fields", [])

    questions = [
        QUESTIONS[field]
        for field in missing_fields
        if field in QUESTIONS
    ]

    pending = state.get("pending_location")
    if pending and pending["candidates"]:
        options = "\n".join(
            f"{index}. {place_label(candidate['display_name'])}"
            for index, candidate in enumerate(pending["candidates"], 1)
        )
        questions.append(
            f"Which {pending['side']} did you mean? Reply with a number or another place.\n{options}"
        )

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
        "validated_answer": message,
        "clarification_message" : message,
        "clarification_required" : True
    }