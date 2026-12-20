import os, re, certifi, airportsdata, pycountry, requests
import httpx, asyncio
from dotenv import load_dotenv

load_dotenv()

os.environ['SSL_CERT_FILE'] = certifi.where()
os.environ['REQUESTS_CA_BUNDLE'] = certifi.where()

API_KEY= os.getenv('AVIATIONSTACK_API_KEY')

BASE_URL = "https://api.apilayer.net/aviationstack/v1/flights"

def format_flight(flight: dict):
    airline = flight.get("airline", {}).get("name") or "Unknown airline"
    flight_number = flight.get("flight", {}).get("iata") or "Unknown flight number"
    status = flight.get("flight_status") or "Unknown"

    dep = flight.get("departure", {}) or {}
    arr = flight.get("arrival", {}) or {}

    dep_airport = dep.get("airport") or "Unknown departure airport"
    dep_iata = dep.get("iata") or "Unknown"
    dep_terminal = dep.get("terminal") or "N/A"
    dep_gate = dep.get("gate") or "N/A"
    dep_scheduled = dep.get("scheduled") or "Unknown"
    dep_delay = dep.get("delay")
    dep_delay_text = f"{dep_delay} minutes" if dep_delay is not None else "N/A"

    arr_airport = arr.get("airport") or "Unknown arrival airport"
    arr_iata = arr.get("iata") or "Unknown"
    arr_terminal = arr.get("terminal") or "N/A"
    arr_gate = arr.get("gate") or "N/A"
    arr_scheduled = arr.get("scheduled") or "Unknown"
    arr_delay = arr.get("delay")
    arr_delay_text = f"{arr_delay} minutes" if arr_delay is not None else "N/A"

    return f"""
Airline: {airline}
Flight: {flight_number}
Status: {status}

Departure:
- Airport: {dep_airport}
- IATA: {dep_iata}
- Terminal: {dep_terminal}
- Gate: {dep_gate}
- Scheduled: {dep_scheduled}
- Delay: {dep_delay_text}

Arrival:
- Airport: {arr_airport}
- IATA: {arr_iata}
- Terminal: {arr_terminal}
- Gate: {arr_gate}
- Scheduled: {arr_scheduled}
- Delay: {arr_delay_text}
""".strip()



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
) -> str:
    if not API_KEY:
        return "Flight API is not configured."

    if not origin_iatas or not destination_iata:
        return "Origin and destination airports are required."

    if not 1 <= limit <= 100:
        return "Flight search limit must be between 1 and 100"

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
        return "Invalid airport codes."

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
    errors = []

    for origin, flights, error in results:
        if error:
            errors.append(f"{origin}: {error}")
            continue

        flights_by_origin[origin]= flights

    if not flights_by_origin:
        return "Flight searchs failed: \n" + "\n".join(errors)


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

    if not selected_flights:
        result = "No live flight data found."
    else:
        result = "\n\n---\n\n".join(
            format_flight(flight)
            for flight in selected_flights
        )

    if errors:
        result += "\n\nPartial search failures:\n"
        result += "\n".join(errors)

    result += (
        "\n\nNote: Flight status data does not represent "
        "bookable flight offers or ticket prices."
    )

    return result