import os, certifi
import httpx, asyncio
from dotenv import load_dotenv
from pydantic import ValidationError

from models.aviationstack import RawEndpoint, RawFlight
from models import FlighStatus, FlightEndpoint, FlightProviderResult, ProviderError, FlightCapabilities

load_dotenv()

os.environ['SSL_CERT_FILE'] = certifi.where()
os.environ['REQUESTS_CA_BUNDLE'] = certifi.where()

API_KEY= os.getenv('AVIATIONSTACK_API_KEY')

BASE_URL = "https://api.apilayer.net/aviationstack/v1/flights"


def normalize_endpoint(endpoint: RawEndpoint) -> FlightEndpoint:
    return FlightEndpoint(
        airport=endpoint.airport,
        iata=endpoint.iata,
        terminal=endpoint.terminal,
        gate=endpoint.gate,
        scheduled_time=endpoint.scheduled,
        delay_minutes=endpoint.delay,
    )


def normalize_flight(flight: RawFlight) -> FlighStatus:
    return FlighStatus(
        airline=flight.airline.name,
        flight_number=flight.flight.iata,
        status=flight.flight_status,
        departure=normalize_endpoint(flight.departure),
        arrival=normalize_endpoint(flight.arrival),
    )


async def fetch_flights(origin: str, destination :str, limit : int, http_client, semaphore):
    params = {
        "access_key" : API_KEY,
        "dep_iata" : origin,
        "arr_iata": destination,
        "limit" : limit
    }

    try:
        async with semaphore:
            response = await http_client.get(
                BASE_URL,
                params= params,
                timeout= 15.0
            )

        response.raise_for_status()

        data = response.json()

        if not isinstance(data, dict) or "error" in data:
            return origin, [], "Flight provider error."

        flights = data.get("data")

        if not isinstance(flights, list):
            return origin, [], "Invalid provider response."

        return origin, flights, None
    except httpx.TimeoutException:
        return origin, [], "Flight search timed out."
    
    except httpx.HTTPStatusError:
        return origin, [], "Flight provider returned an error."

    except httpx.RequestError:
        return origin, [], "Unable to reach flight provider."

    except ValueError:
        return origin, [], "Invalid provider response."


async def search_flights(
        origin_iatas : list[str],
        destination_iata: str,
        http_client: httpx.AsyncClient,
        limit : int = 10
) -> FlightProviderResult:
    if not API_KEY:
        return FlightProviderResult(
            data_type="FLIGHT_STATUS",
            provider="aviationstack",
            status="FAILED",
            errors=[
                ProviderError(
                    code="API_NOT_CONFIGURED",
                    message="Flight API is not configured.",
                )
            ],
        )

    if not origin_iatas or not destination_iata:
        return FlightProviderResult(
            data_type="FLIGHT_STATUS",
            provider="aviationstack",
            status="FAILED",
            errors=[
                ProviderError(
                    code="MISSING_AIRPORT_CODES",
                    message="Origin and destination airports are required.",
                )
            ],
        )

    if not 1 <= limit <= 100:
        return FlightProviderResult(
            data_type="FLIGHT_STATUS",
            provider="aviationstack",
            status="FAILED",
            errors=[
                ProviderError(
                    code="INVALID_LIMIT",
                    message="Flight search limit must be between 1 and 100.",
                )
            ],
        )

    # Normalize and remove duplicate aiport codes
    origins = list(
        dict.fromkeys(
            origin.strip().upper()
            for origin in origin_iatas
            if origin.strip()
        )
    )

    destination = destination_iata.strip().upper()

    if not origins or not destination:
        return FlightProviderResult(
            data_type="FLIGHT_STATUS",
            provider="aviationstack",
            status="FAILED",
            errors=[
                ProviderError(
                    code="INVALID_AIRPORT_CODES",
                    message="Invalid airport codes.",
                )
            ],
        )

    semaphore = asyncio.Semaphore(5)

    # Searching across all origin airports concurrently
    results = await asyncio.gather(
        *(
            fetch_flights(
                origin=origin,
                destination=destination,
                limit=limit,
                http_client=http_client,
                semaphore=semaphore,
            )
            for origin in origins
        )
    )

    flights_by_origin = {}
    provider_errors = []

    for origin, flights, error in results:
        if error:
            provider_errors.append(
                ProviderError(
                    code="SEARCH_FAILED",
                    message=error,
                    source=origin,
                )
            )
            continue

        flights_by_origin[origin]= flights

    if not flights_by_origin:
        return FlightProviderResult(
            data_type="FLIGHT_STATUS",
            provider="aviationstack",
            status="FAILED",
            errors=provider_errors,
        )


    normalized_flights = []
    seen = set()

    # Keep round-robin ordering, counting only valid, unique records toward the limit.
    for index in range(max(map(len, flights_by_origin.values()))):
        for origin, flights in flights_by_origin.items():
            if index >= len(flights):
                continue

            try:
                raw = RawFlight.model_validate(flights[index])
                if raw.departure.iata != origin or raw.arrival.iata != destination:
                    raise ValueError("Unexpected route")
            except (ValidationError, ValueError):
                provider_errors.append(ProviderError(
                    code="INVALID_FLIGHT_DATA",
                    message="Provider returned an invalid flight record.",
                    source=origin,
                ))
                continue

            key = (origin, destination, raw.flight.iata.upper(), raw.departure.scheduled)
            if key in seen:
                continue
            seen.add(key)
            normalized_flights.append(normalize_flight(raw))
            if len(normalized_flights) == limit:
                break
        if len(normalized_flights) == limit:
            break

    if normalized_flights:
        status  = (
            "PARTIAL_SUCCESS"
            if provider_errors
            else "SUCCESS"
        )
    elif provider_errors:
        status = "FAILED"
    else:
        status = "NO_RESULTS"

    return FlightProviderResult(
        provider= "aviationstack",
        status= status,
        data_type= "FLIGHT_STATUS",
        capabilities= FlightCapabilities(
            live_fares= False,
            bookable_inventory= False,
            requested_date_verified= False
        ),
        results= normalized_flights,
        errors= provider_errors
    )