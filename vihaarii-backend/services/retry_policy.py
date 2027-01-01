from models.agent_result import AgentResult


MAX_ITINERARY_ATTEMPTS = 3


def should_retry(
    result: AgentResult,
    attempts: int,
    max_attempts: int,
    remaining_seconds: float,
    minimum_retry_budget: float
) -> bool:
    if result.status not in {
        "FAILED",
        "PARTIAL_SUCCESS",
    }:
        return False

    if not result.retryable:
        return False

    if attempts >= max_attempts:
        return False

    if remaining_seconds < minimum_retry_budget:
        return False

    return True