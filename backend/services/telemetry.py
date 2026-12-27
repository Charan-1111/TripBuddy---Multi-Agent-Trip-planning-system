"""Log-based metrics and spans. Request IDs are correlation fields, never labels."""

import logging
import time
from contextlib import contextmanager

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
