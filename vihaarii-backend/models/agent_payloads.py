from pydantic import BaseModel, Field

from .final_response import FinalTravelDraft

class FinalAgentData(BaseModel):
    draft : FinalTravelDraft | None = None

    validated_answer : str = Field(
        min_length= 1
    )

    validation_issues: list[str] = Field(
        default_factory= list
    )

    fallback_used : bool = False



class ClarificationData(BaseModel):
    message : str = Field(
        min_length= 1
    )

    missing_fields : list[str] = Field(
        default_factory= list
    )