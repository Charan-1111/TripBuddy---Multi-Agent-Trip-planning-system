from pydantic import BaseModel, Field, field_validator, model_validator

class TravelRequest(BaseModel):
    message : str = Field(
        min_length= 1,
        max_length= 5000,
        description= "User's travel planning request"
    )
    latitude : float | None = Field(
        default= None,
        ge= -90,
        le= 90
    )

    longitude : float | None = Field(
        default= None,
        ge= -180,
        le= 180
    )
    thread_id : str | None = Field(
        default= None,
        min_length=1,
        max_length=256,
        description= "Conversation thread identifier"
    )

    @field_validator("message")
    @classmethod
    def validate_message(cls, value : str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Message cannot be empty")

        return value

    @model_validator(mode="after")
    def validate_coordinates(self):
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError(
                "Latitude and longitude must be provided together"
            )

        return self

    """
        Add validator requiring both coordinates together
        when either is supplied
    """