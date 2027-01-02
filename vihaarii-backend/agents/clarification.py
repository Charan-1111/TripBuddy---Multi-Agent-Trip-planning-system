import re
import time

from langchain_core.messages import AIMessage

from constants import QUESTIONS
from graph import TravelState
from models.agent_payloads import ClarificationData
from models.agent_types import ClarificationAgentResult
from services.agent_execution import build_task_id, elapsed_ms


def place_label(value: str) -> str:
    plain = re.sub(r"(?i)(?:https?://|www\.)\S+", "", value)
    return " ".join(re.sub(r"[^\w ,.'’()-]", " ", plain).split())[:160]


def clarification_agent(state: TravelState) -> dict:
    started = time.monotonic()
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
        numbered_questions = "\n".join(
            f"{index}. {question}" for index, question in enumerate(questions, start=1)
        )
        message = f"I need a few more details to plan your trip.\n\n{numbered_questions}"

    result = ClarificationAgentResult(
        agent_name="clarification",
        task_id=build_task_id(state.get("request_id", "-"), "clarification"),
        status="SUCCESS",
        data=ClarificationData(message=message, missing_fields=missing_fields),
        execution_time_ms=elapsed_ms(started),
    )

    return {
        "clarification_agent_result": result.model_dump(mode="json"),
        "messages": [AIMessage(content=message)],
        "validated_answer": message,
        "clarification_message": message,
        "clarification_required": True,
    }
