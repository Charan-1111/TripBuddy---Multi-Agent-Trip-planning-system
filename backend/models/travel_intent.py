from datetime import date
from decimal import Decimal
from typing import Literal
from pydantic import BaseModel, Field

"""
    Most of the fields are optional
    Because the user may rarely provide all the information at once
    So the supervisor needs to check all these and get the clarification
"""
class TravelIntent(BaseModel):
    origin: str | None = None
    destination: str | None = None
    departure_date: date | None = None
    return_date: date | None = None

    trip_type : Literal[
        "ONE_WAY",
        "ROUND_TRIP"
    ] | None = None

    adults : int | None = Field(default= None, ge= 1)
    children: int | None = Field(default= 0, ge= 0)
    infants: int | None = Field(default= 0, ge= 0)
    total_budget: Decimal | None = Field(
        default= None,
        ge= 0
    )
    currency : str | None = None

    cabin_class : Literal[
        "ECONOMY",
        "PREMIUM_ECONOMY",
        "BUSINESS",
        "FIRST"
    ] | None = None

    travel_style : Literal[
        "BUDGET",
        "STANDARD",
        "LUXURY"
    ] | None = "STANDARD"

    non_stop : bool | None = None

    flight_budget : Decimal | None = Field(
        default= None,
        ge= 0
    )

    hotel_budget : Decimal | None = Field(
        default= None,
        ge= 0
    )

    # requested_services : Literal[
    #     "flight",
    #     "hotel",
    #     "itinerary",
    #     "bus",
    #     "train"
    # ]