from typing import Generic, TypeVar, Literal
from pydantic import BaseModel, Field

T = TypeVar("T")


class ProviderError(BaseModel):
    code : str
    message : str
    source : str | None = None


class ProviderResult(BaseModel, Generic[T]):
    provider : str
    status : Literal[
        "SUCCESS",
        "PARTIAL_SUCCESS",
        "NO_RESULTS",
        "FAILED"
    ]

    results : list[T] = Field(default_factory= list)

    errors: list[ProviderError] = Field(
        default_factory= list
    )