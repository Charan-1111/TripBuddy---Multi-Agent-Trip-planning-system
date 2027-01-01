import time

from models.provider import ProviderError, PROVIDER_STATUS
from models.agent_result import AgentStatus

RETRYABLE_PROVIDER_ERRORS = {
    "PROVIDER_TIMEOUT",
    "NETWORK_ERROR"
}


def build_task_id(
    request_id : str,
    agent_name : str
):
    return f"{request_id}.{agent_name}"


def elapsed_ms(started: float) -> int:
    return int(
        (time.monotonic() - started) * 1000
    )

def has_retryable_error(
    errors : list[ProviderError],
) -> bool:
    return any(
        error.code in RETRYABLE_PROVIDER_ERRORS
        for error in RETRYABLE_PROVIDER_ERRORS
    )


def map_provider_status(
    status : PROVIDER_STATUS,
) -> AgentStatus:
    mapping : dict[PROVIDER_STATUS, AgentStatus] = {
        "SUCCESS" : "SUCCESS",
        "PARTIAL_SUCCESS" : "PARTIAL_SUCCESS",
        "NO_RESULTS" : "SUCCESS",
        "FAILED" : "FAILED"
    }

    return mapping[status]