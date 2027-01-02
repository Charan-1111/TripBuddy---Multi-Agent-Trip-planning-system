import os

import httpx
from dotenv import load_dotenv
from pydantic import ValidationError

from models import GeocodingResult, ProviderError, ProviderResult

load_dotenv()
LOCATION_API = os.getenv("LOCATION_API")


def _failed(code: str, message: str) -> ProviderResult[GeocodingResult]:
    return ProviderResult[GeocodingResult](
        provider="nominatim", status="FAILED",
        errors=[ProviderError(code=code, message=message, source="geocoding")],
    )


async def get_geolocation_for_provided_place(
    client: httpx.AsyncClient, place: str, country_code: str | None = None,
) -> ProviderResult[GeocodingResult]:
    if not LOCATION_API:
        return _failed("API_NOT_CONFIGURED", "Location lookup is not configured.")
    if not isinstance(place, str) or not 1 <= len(place.strip()) <= 300:
        return _failed("INVALID_LOCATION_QUERY", "Enter a place name of up to 300 characters.")

    params = {"q": place.strip(), "format": "jsonv2", "limit": 5, "addressdetails": 1}
    # Request readable labels and retain localized names for exact matching.
    params.update({"accept-language": "en", "namedetails": 1})
    if country_code:
        params["countrycodes"] = country_code.lower()
    try:
        response = await client.get(LOCATION_API, params=params)
        response.raise_for_status()
        payload = response.json()
    except httpx.TimeoutException:
        return _failed("PROVIDER_TIMEOUT", "Location lookup timed out.")
    except httpx.HTTPStatusError as exc:
        status = exc.response.status_code
        if status == 429:
            return _failed("RATE_LIMITED", "Location lookup rate limit reached.")
        if status in (401, 403):
            return _failed("PROVIDER_ACCESS_DENIED", "Location lookup access denied.")
        return _failed("PROVIDER_UNAVAILABLE", "Location service unavailable.")
    except (httpx.RequestError, httpx.InvalidURL):
        return _failed("NETWORK_ERROR", "Could not reach the location service.")
    except ValueError:
        return _failed("INVALID_RESPONSE", "Invalid location response.")

    if not isinstance(payload, list):
        return _failed("INVALID_RESPONSE", "Expected a list of locations.")

    results, errors = [], []
    for item in payload[:5]:
        try:
            results.append(GeocodingResult.model_validate(item))
        except ValidationError:
            errors.append(ProviderError(
                code="INVALID_GEOCODING_RESULT", message="Invalid location record.", source="geocoding"
            ))
    if results:
        status = "PARTIAL_SUCCESS" if errors else "SUCCESS"
    else:
        status = "FAILED" if errors else "NO_RESULTS"
    return ProviderResult[GeocodingResult](
        provider="nominatim", status=status, results=results, errors=errors
    )
