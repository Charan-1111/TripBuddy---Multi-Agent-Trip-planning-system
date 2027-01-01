import pycountry
from datetime import date
from decimal import Decimal
from typing import Annotated, Literal
from pydantic import BaseModel, Field, StringConstraints, field_validator

from .route import TravelMode
from .travels import Clock, OvernightTransport

"""
    Most of the fields are optional
    Because the user may rarely provide all the information at once
    So the supervisor needs to check all these and get the clarification
"""

Budget_Scope = Literal["PER_PERSON", "PER_GROUP"]

Preference = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class TravelIntent(BaseModel):
    origin: str | None = None
    destination: str | None = Field(default=None, max_length=150)

    origin_country_code : str | None = None
    origin_region : str | None = None

    destination_country_code : str | None = None
    destination_region: str | None = Field(default=None, max_length=150)

    departure_date: date | None = None
    return_date: date | None = None

    travel_mode: TravelMode | None = None
    arrival_time: Clock | None = None
    departure_time: Clock | None = None
    arrival_buffer_minutes: int | None = Field(default=None, ge=0, le=1440)
    departure_buffer_minutes: int | None = Field(default=None, ge=0, le=1440)
    hotel_check_in: Clock | None = None
    hotel_check_out: Clock | None = None

    overnight_transports: list[OvernightTransport] | None = Field(
        default=None,
        max_length=30,
    )

    trip_type : Literal[
        "ONE_WAY",
        "ROUND_TRIP"
    ] | None = None

    adults : int | None = Field(default= None, ge= 1)
    children: int | None = Field(default= 0, ge= 0)
    infants: int | None = Field(default= 0, ge= 0)
    
    rooms: int | None = Field(default=None, ge=1)
    room_type: str | None = Field(default=None, max_length=80)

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

    total_budget: Decimal | None = Field(
        default= None,
        ge= 0
    )

    flight_budget : Decimal | None = Field(
        default= None,
        ge= 0
    )

    hotel_budget : Decimal | None = Field(
        default= None,
        ge= 0
    )

    total_budget_scope : Budget_Scope | None = None
    flight_budget_scope : Budget_Scope | None = None
    hotel_budget_scope : Budget_Scope | None = None

    requires_live_fares: bool | None = None

    requires_live_hotel_prices : bool | None = None
    requires_hotel_availability : bool | None = None

    requested_services : list[
        Literal["flight", "hotel", "itinerary"]
    ] | None = None

    interests : list[Preference] = Field(
        default_factory= list,
        max_length= 10
    )

    dietary_preferences : list[Preference] = Field(
        default_factory= list,
        max_length= 5
    )

    places_to_avoid: list[Preference] = Field(default_factory=list, max_length=10)

    travel_pace: Literal[
        "RELAXED",
        "MODERATE",
        "FAST"
    ] | None = None

    accessibility_requirements: list[Preference] = Field(
        default_factory= list,
        max_length= 5
    )


    @field_validator("origin_country_code", "destination_country_code")
    @classmethod
    def normalize_country(cls, value: str | None):
        if value is None:
            return None
        code = value.strip().upper()
        if not pycountry.countries.get(alpha_2=code):
            raise ValueError("Expected an ISO two-letter country code")
        return code

    @field_validator("currency")
    @classmethod
    def normalize_currency(cls, value: str | None):
        if value is None:
            return None

        return value.strip().upper()