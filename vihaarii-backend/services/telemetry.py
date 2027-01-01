"""Log-based metrics and spans. Request IDs are correlation fields, never labels."""

import logging
import time
from contextlib import contextmanager

from models.agent_result import AgentResult

logger = logging.getLogger("tripbuddy.planning")


def metric(name: str, value: float = 1, **labels: str) -> None:
    logger.info("metric=%s value=%s labels=%s", name, value, labels)


@contextmanager
def span(request_id: str, stage: str, attempt: int = 0):
    started = time.monotonic()
    try:
        yield
    finally:
        logger.info(
            "request=%s stage=%s attempt=%d elapsed_ms=%d",
            request_id, stage, attempt, (time.monotonic() - started) * 1000,
        )


def record_itinerary_attempt(request_id: str, attempt: int, outcome: str, elapsed_ms: int,
                             retryable: bool) -> None:
    status = "SUCCESS" if outcome == "success" else "FAILED"
    logger.info(
        "request=%s task=%s.itinerary_agent stage=itinerary_agent attempt=%d "
        "status=%s elapsed_ms=%d retryable=%s outcome=%s",
        request_id, request_id, attempt, status, elapsed_ms, retryable, outcome,
    )
    metric("itinerary_generation_attempts_total", outcome=outcome,
           kind="initial" if attempt == 1 else "retry")


def record_search_attempt(request_id: str, result: AgentResult, attempt: int) -> None:
    """Record one completed provider attempt without logging travel data."""
    kind = "initial" if attempt == 1 else "retry"
    logger.info(
        "request=%s task=%s stage=%s attempt=%d status=%s elapsed_ms=%d retryable=%s",
        request_id, result.task_id, result.agent_name, attempt, result.status,
        result.execution_time_ms, result.retryable,
    )
    metric("search_attempts_total", agent=result.agent_name, kind=kind, status=result.status)
