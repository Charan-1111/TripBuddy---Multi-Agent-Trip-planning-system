from datetime import date, datetime
from typing import Literal
from decimal import Decimal
from pydantic import BaseModel, Field, model_validator

class FlightSearchRequest(BaseModel):
    origin : str = Field(pattern=r"[A-Z]{3}$")
    destination : str = Field(pattern=r"[A-Z]{3}$")
    departure_date : date
    return_date : date | None = None
    adults : int = Field(default= 1, ge= 1)
    children : int = Field(default= 0, ge= 0)
    infants : int = Field(default= 0, ge= 0)
    cabin_class : Literal[
        "ECONOMY",
        "PREMIUM_ECONOMY",
        "BUSINESS",
        "FIRST"
    ] = "ECONOMY"
    currency : str = Field(
        default= "INR",
        pattern= r"[A-Z]{3}$"
    )
    max_total_price : Decimal | None = Field(
        default= None,
        ge= 0
    )
    non_stop : bool = False

    @model_validator(mode= "after")
    def validate_search(self):
        if self.origin == self.destination:
            raise ValueError(
                "Origin and Destination must be different"
            )

        if (
            self.return_date and self.return_date < self.departure_date
        ):
            raise ValueError(
                "Return date cannot be precede departure date"
            )

        return self


class FlighStatus(BaseModel):
    airline : str
    flight_number : str
    origin : str
    destination : str
    status : str
    departure_time : datetime | None = None
    arrival_time : datetime | None = None