from pydantic import BaseModel, Field, model_validator
from typing import Literal, Generic, TypeVar

T = TypeVar("T")

AgentStatus = Literal[
    "SUCCESS",
    "PARTIAL_SUCCESS",
    "FAILED",
    "SKIPPED",
]

class AgentResult(BaseModel, Generic[T]):
    agent_name : str = Field(min_length= 1)
    task_id : str = Field(min_length= 1)
    status : AgentStatus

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

    execution_time_ms : int = Field(ge= 0)
    retryable : bool = False

    @model_validator(mode= "after")
    def validate_execution_result(self):
        if self.status in {"SUCCESS", "PARTIAL_SUCCESS"}:
            if self.data is None:
                raise ValueError(
                    "Successful agent execution requires data."
                )

        if self.status == "PARTIAL_SUCCESS":
            if not self.warnings and not self.errors:
                raise ValueError(
                    "Partial success requires a warning or error."
                )

        if self.status == "FAILED":
            if not self.errors:
                raise ValueError(
                    "Failed execution requires an error."
                )

        if self.status == "SKIPPED":
            if self.data is not None:
                raise ValueError(
                    "Skipped execution cannot contain data."
                )

            if not self.warnings:
                raise ValueError(
                    "Skipped execution requires a reason."
                )

        if self.status in {"SUCCESS", "SKIPPED"}:
            if self.retryable:
                raise ValueError(
                    "Successful or skipped tasks cannot be retryable."
                )

        return self