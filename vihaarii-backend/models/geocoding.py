from typing import Literal

import pycountry
from pydantic import BaseModel, ConfigDict, Field, field_validator

from .provider import ProviderError


class GeocodingAddress(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    city: str | None = None
    town: str | None = None
    village: str | None = None
    municipality: str | None = None
    state: str | None = None
    region: str | None = None
    country: str | None = None
    country_code: str | None = Field(default=None, pattern=r"^[a-zA-Z]{2}$")


    @field_validator("country_code")
    @classmethod
    def validate_country(cls, code: str | None):
        if code and not pycountry.countries.get(alpha_2=code.upper()):
            raise ValueError("Invalid country code")
        return code


class GeocodingResult(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, allow_inf_nan=False)

    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    display_name: str = Field(min_length=1, max_length=500)
    name: str | None = None
    namedetails: dict[str, str] | None = None
    importance: float | None = None
    addresstype: str | None = None
    address: GeocodingAddress | None = None

    @field_validator("lat", "lon", "importance", mode="before")
    @classmethod
    def reject_booleans(cls, value):
        if isinstance(value, bool):
            raise ValueError("Expected a number")
        return value

    def labels(self) -> set[str]:
        address = self.address or GeocodingAddress()
        return {v.casefold() for v in (
            self.display_name, self.name, address.state, address.region,
            address.country, address.country_code, address.city, address.town,
            address.village, address.municipality,
        ) if v}


class LocationResolution(BaseModel):
    status: Literal["RESOLVED", "AMBIGUOUS", "NOT_FOUND", "PROVIDER_FAILED"]
    location: GeocodingResult | None = None
    candidates: list[GeocodingResult] = Field(default_factory=list)
    errors: list[ProviderError] = Field(default_factory=list)
