from datetime import date, datetime
from typing import Literal
from decimal import Decimal
from pydantic import BaseModel, Field, model_validator
from .provider import ProviderResult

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


class FlightEndpoint(BaseModel):
    airport : str | None = None
    iata : str | None = None
    terminal : str | None = None
    gate : str | None = None
    scheduled_time : datetime | None = None
    delay_minutes : int | None = None



class FlighStatus(BaseModel):
    airline : str
    flight_number : str
    status : str

    departure : FlightEndpoint
    arrival : FlightEndpoint


class FlightCapabilities(BaseModel):
    live_fares: bool = False
    bookable_inventory: bool = False
    requested_date_verified: bool = False
    passenger_count_verified: bool = False
    cabin_class_verified: bool = False
    non_stop_verified: bool = False
    budget_verified: bool = False


class FlightProviderResult(ProviderResult[FlighStatus]):
    data_type: Literal["FLIGHT_STATUS"]

    capabilities: FlightCapabilities = Field(
        default_factory= FlightCapabilities
    )