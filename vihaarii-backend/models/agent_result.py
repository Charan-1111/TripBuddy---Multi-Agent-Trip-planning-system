from pydantic import BaseModel, Field
from typing import Literal, Generic, TypeVar

T = TypeVar("T")

class AgentResult(BaseModel):
    agent_name : str
    task_id : str
    status : Literal[
        "SUCCESS",
        "PARTIAL_SUCCESS",
        "FAILED",
        "SKIPPED"
    ]

    data : T | None = None

    evidence_ids : list[str] = Field(
        default_factory= list
    )

    warnings : list[str] = Field(
        default_factory= list
    )

    errors : list[str] = Field(
        default_factory= list
    )

    execution_time_ms : int
    retryable : bool = False