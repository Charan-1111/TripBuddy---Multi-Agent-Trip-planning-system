from typing import Generic, TypeVar, Literal
from pydantic import BaseModel, Field

T = TypeVar("T")

PROVIDER_STATUS = Literal[
        "SUCCESS",
        "PARTIAL_SUCCESS",
        "NO_RESULTS",
        "FAILED"
    ]


class ProviderError(BaseModel):
    code : str
    message : str
    source : str | None = None


class ProviderResult(BaseModel, Generic[T]):
    provider : str
    status : PROVIDER_STATUS

    results : list[T] = Field(default_factory= list)

    errors: list[ProviderError] = Field(
        default_factory= list
    )