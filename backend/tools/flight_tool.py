import os, re, certifi
import httpx, asyncio
from dotenv import load_dotenv
from pydantic import ValidationError

from models import FlighStatus, FlightEndpoint, ProviderResult, ProviderError

load_dotenv()

os.environ['SSL_CERT_FILE'] = certifi.where()
os.environ['REQUESTS_CA_BUNDLE'] = certifi.where()

API_KEY= os.getenv('AVIATIONSTACK_API_KEY')

BASE_URL = "https://api.apilayer.net/aviationstack/v1/flights"


def normalize_flight(flight : dict) -> FlighStatus:
    airline = flight.get("airline") or {}
    flight_info = flight.get("flight") or {}
    departure = flight.get("departure") or {}
    arrival = flight.get("arrival") or {}

    return FlighStatus(
        airline= airline.get("name"),
        flight_number= flight_info.get("iata"),
        status= flight_info.get("flight_status"),

        departure= FlightEndpoint(
            airport= departure.get("airport"),
            iata= departure.get("iata"),
            terminal= departure.get("terminal"),
            gate= departure.get("gate"),
            scheduled_time= departure.get("scheduled"),
            delay_minutes= departure.get("delay")
        ),

        arrival=FlightEndpoint(
            airport=arrival.get("airport"),
            iata=arrival.get("iata"),
            terminal=arrival.get("terminal"),
            gate=arrival.get("gate"),
            scheduled_time=arrival.get("scheduled"),
            delay_minutes=arrival.get("delay")
        )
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

        flights = data.get("data", [])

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
) -> ProviderResult[FlighStatus]:
    if not API_KEY:
        return ProviderResult[FlighStatus](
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
        return ProviderResult[FlighStatus](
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
        return ProviderResult[FlighStatus](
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
        return ProviderResult[FlighStatus](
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
        return ProviderResult[FlighStatus](
            provider="aviationstack",
            status="FAILED",
            errors=provider_errors,
        )


    # Selecting flights using round-robin
    selected_flights = []

    max_flights = max(
        map(len, flights_by_origin.values()),
        default=0
    )

    for index in range(max_flights):

        for origin, flights in flights_by_origin.items():

            if index < len(flights):
                selected_flights.append(flights[index])

            if len(selected_flights) >= limit:
                break

        if len(selected_flights) >= limit:
            break

    normalized_flights = []

    for flight in selected_flights:
        try:
            normalized_flights.append(normalize_flight(flight))
        except ValidationError:
            provider_errors.append(
                ProviderError(
                    code= "INVALID_FLIGHT_DATA",
                    message= "Provider returned an invalid flight record."
                )
            )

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

    return ProviderResult[FlighStatus](
        provider = "aviationstack",
        status = status,
        results = normalized_flights,
        errors = provider_errors
    )