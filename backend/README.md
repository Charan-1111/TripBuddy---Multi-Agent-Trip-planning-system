# TripBuddy backend

TripBuddy turns a natural-language travel request into a conversation, a set of search results, or a day-by-day itinerary. A FastAPI endpoint runs a LangGraph workflow and saves conversation state in PostgreSQL. Clients can request flights, hotels, an itinerary, or any combination in one message.

| Service | What the API returns | What to expect |
| --- | --- | --- |
| Flights | Aviationstack route records with airline, flight number, departure and arrival details | The current search sends airport codes only. Dates, cabin class, party size and budget do not filter the provider query. |
| Hotels | Up to five Tavily web results with titles, links, descriptions and relevance scores | These are research leads. Verify availability and rates with the property. |
| Itinerary | Days, activities, locations, optional cost estimates and recommendations | Groq generates the plan. Costs are estimates. |

The API does not reserve tickets, book rooms or process payments.

## Run locally

Use Python 3.12 to match the [Dockerfile](Dockerfile). You also need a PostgreSQL database and credentials for the providers below. Start in the repository root and run the remaining commands from `backend/` unless otherwise indicated. The application imports packages such as `server` and `graph` from this directory.

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

### 1. Prepare PostgreSQL

Use an existing database or start a disposable development instance with Docker. This example binds PostgreSQL to the local machine and removes the container when stopped. Use a persistent database for conversations you want to keep.

```bash
docker run --name tripbuddy-dev-db --rm -d \
  -e POSTGRES_DB=tripbuddy \
  -e POSTGRES_USER=tripbuddy \
  -e POSTGRES_PASSWORD=localdev \
  -p 127.0.0.1:5432:5432 postgres:16
docker exec tripbuddy-dev-db pg_isready -U tripbuddy -d tripbuddy
```

Wait for PostgreSQL to accept connections. On startup, `AsyncPostgresSaver.setup()` creates or updates the checkpoint tables. The database role needs permission to create and update those objects.

### 2. Configure the environment

Create or update `backend/.env` for a local Python run. Replace the placeholders with your own credentials and geocoding endpoint. Keep credentials out of version control.

```dotenv
DATABASE_URL=postgresql://tripbuddy:localdev@127.0.0.1:5432/tripbuddy?sslmode=disable
GROQ_API_KEY=replace_me
TAVILY_API_KEY=replace_me
AVIATIONSTACK_API_KEY=replace_me
LOCATION_API=https://your-geocoder.example/search
MAX_ITINERARY_DAYS=30
PORT=8000
```

| Variable | Used by |
| --- | --- |
| `DATABASE_URL` | Required at startup. The server adds `sslmode=require` when omitted. The explicit `disable` setting above is for the local development database only. |
| `GROQ_API_KEY` | Required at import time. [The LLM client](llm/groq.py) uses `openai/gpt-oss-120b`. |
| `TAVILY_API_KEY` | Required for hotel research. A missing key returns `API_NOT_CONFIGURED` for that search. |
| `AVIATIONSTACK_API_KEY` | Authenticates flight lookups. |
| `LOCATION_API` | Nominatim-compatible search URL. Receives `q`, `format=jsonv2`, `addressdetails=1`, `limit=5` and an optional `countrycodes` filter. Candidates need valid coordinates and a display name. Recognized IATA codes bypass geocoding. |
| `MAX_ITINERARY_DAYS` | Positive integer, default `30`. Counts both the first and last day. |
| `PORT` | Listening port for `python main.py`, default `8000`. |

### 3. Start the API

```bash
python main.py
```

For automatic reload during development, use `python -m uvicorn main:app --reload --port 8000` instead. Open [Swagger UI](http://localhost:8000/docs) to try requests or inspect the [OpenAPI schema](http://localhost:8000/openapi.json).

From another terminal, check that the web server is responding.

```bash
curl -fsS http://localhost:8000/health
```

```json
{"status":"ok","message":"AI Travel Planner API is running"}
```

The health handler returns a static response. It does not query the database or external providers on each check.

### Docker Compose

The [repository Compose file](../compose.yaml) reads **`.env` in the repository root** for the backend service. Put the required settings there and keep `PORT=8000` to match the port mapping and health check. Compose does not provision PostgreSQL. Use a database address reachable from inside the container. On Docker Desktop, use `host.docker.internal` for a reachable host database because `localhost` points to the backend container itself.

Run from the repository root.

```bash
docker compose up --build backend
```

To include the frontend, run `docker compose up --build`. The default frontend address is [localhost:3000](http://localhost:3000).

## Plan a trip

### POST /api/travel

Send JSON with a `message`. Describe the services, dates, travelers and preferences in the message. The backend extracts the structured travel intent.

| Field | Type | Rules |
| --- | --- | --- |
| `message` | string | Required, 1–5,000 characters. Whitespace-only messages are rejected. |
| `latitude` | number | Optional, −90 to 90. Supply both coordinates together. |
| `longitude` | number | Optional, −180 to 180. Used with latitude when the flight origin is missing. |
| `thread_id` | string | Omit for a new conversation. Reuse the returned ID to continue it. |

For an itinerary without provider searches, try the following request. Adjust the dates if they have passed.

```bash
curl -sS http://localhost:8000/api/travel \
  -H 'Content-Type: application/json' \
  -d '{"message":"Create a Jaipur itinerary for two adults from 2030-02-10 through 2030-02-12. We like forts and street food. Our total group budget is INR 25000."}'
```

For a combined search, specify the origin or include coordinates. This example uses coordinates near Bengaluru.

```bash
curl -sS http://localhost:8000/api/travel \
  -H 'Content-Type: application/json' \
  -d '{
    "message":"Find round-trip flights from my location to Goa, hotels and a daily itinerary for two adults from 2030-03-10 to 2030-03-14.",
    "latitude":12.9716,
    "longitude":77.5946
  }'
```

### Handle a clarification

A valid HTTP request can still lack trip details. For example, a hotel request without a checkout date may return the following **illustrative response excerpt**.

```json
{
  "success": true,
  "thread_id": "user_1234567890abcdef1234567890abcdef",
  "answer": "When would you like to return?",
  "clarification_required": true,
  "missing_fields": ["return_date"],
  "flight_results": null,
  "hotel_results": null,
  "itinerary": null
}
```

Display `answer` and send the user's reply with the actual `thread_id` from the previous response.

```bash
curl -sS http://localhost:8000/api/travel \
  -H 'Content-Type: application/json' \
  -d '{
    "thread_id":"user_1234567890abcdef1234567890abcdef",
    "message":"We will check out on 2030-03-14."
  }'
```

The [request runner](logic/run_travel_agent.py) generates a `user_`-prefixed UUID when no ID is supplied. It resets search results, airport selections, itinerary and clarification flags on each turn. Messages accumulate in the checkpoint. Previously supplied coordinates can persist when omitted on a later turn. Start a new thread for a separate trip.

### Read the response

A successful handler call returns HTTP 200 with `success: true`. Check `clarification_required` first, then inspect each requested provider's status. A successful HTTP response can contain a failed search.

| Field | Meaning |
| --- | --- |
| `thread_id`, `answer` | Conversation identifier and latest assistant message. |
| `travel_intent` | Extracted [trip requirements](models/travel_intent.py), when available. |
| `clarification_required`, `missing_fields` | Whether to ask for more information and which fields or validation issues need attention. |
| `flight_results`, `hotel_results` | Nullable [provider results](models/provider.py) with `provider`, `status`, `results` and `errors`. Each error has a code, message and optional source. |
| `itinerary` | Nullable [trip plan](models/travels.py) with destination, duration, currency, daily activities, optional total estimate and recommendations. |
| `llm_calls` | Call count reported by the graph for this turn. |

Provider statuses are `SUCCESS`, `PARTIAL_SUCCESS`, `NO_RESULTS` and `FAILED`. For partial results, show usable records and inspect `errors` for gaps.

- **HTTP 422** indicates request validation failed. Inspect `detail` for fields such as a blank message or an unpaired coordinate.
- **HTTP 500** with `{"detail":"Unable to generate travel plan."}` means the handler caught an exception. Check the server logs for the underlying error.

## How the planner works

The [graph builder](graph/builder.py) wires the agents together. [Routing functions](graph/routing.py) select the next step based on the validated intent and requested services.

```mermaid
flowchart TD
    A[Extract travel intent] --> B[Validate trip details]
    B -->|Missing or conflicting details| C[Ask for clarification and end turn]
    B -->|Flights requested| D[Resolve airports]
    D -->|Unresolved| C
    D --> E[Flight search]
    D -->|Hotels also requested| F[Hotel research]
    B -->|Hotels without flights| F
    B -->|Itinerary only| G[Generate itinerary]
    E --> H[Collect search results]
    F --> H
    H -->|Itinerary requested| G
    H -->|Search only| I[Compose final answer]
    G --> I
```

When both searches are requested, flight and hotel agents run in parallel after airport resolution. The itinerary step runs after the searches finish.

### Validation rules

- Every plan needs a service, destination, departure date and adult count. The departure date cannot precede today in `Asia/Kolkata`.
- Flights need an origin or coordinates. Specify one-way or round-trip travel when no return date is supplied. Round trips require a return date, and one-way flights conflict with a return date.
- Hotels require checkout after check-in. Itineraries require an end date and can cover a single day. The itinerary duration limit applies only when an itinerary is requested.
- When specifying a budget, include a currency code and say whether each amount covers one person or the whole group. The validator counts adults, children and infants when comparing per-person amounts with group totals. Flight and hotel allocations together cannot exceed the total.
- Budget issues are returned before the other checks, so resolving one clarification may reveal another.

### Airport selection

For named flight endpoints, the resolver checks explicit country and region qualifiers. It asks for a choice when matches are ambiguous, weak or incomplete. Reply with an option number or a unique region or country using the same `thread_id`. Provider importance only orders the options. A failed geocoder returns a failed flight result while requested hotel and itinerary work can continue.


At startup, [the application](server/application.py) loads [airports.csv](airports.csv), keeping medium and large airports with scheduled service and three-letter IATA codes. [The resolver](services/location_resolver.py) checks for an exact code before geocoding a place name. It considers up to three nearby origin airports for a named place, one for supplied coordinates and one for the destination, within 150 km. An explicit origin takes precedence over coordinates.

## Development and troubleshooting

Run the focused validation suite from `backend/` with the configured environment active.

```bash
python -m unittest -v test_date_validator test_geocoding test_flight_tool test_tavily_tool
```

The tests exercise validation and clarification logic without starting the server. Imports still initialize provider clients. To check the running integration, try the itinerary request above, then a combined request and inspect both provider statuses. Live requests may consume provider quotas.

| Symptom | What to check |
| --- | --- |
| Import fails before Uvicorn starts | Run from `backend/`, activate the virtual environment and check the Groq settings. Ensure `constants/` is present for clarification prompts. |
| PostgreSQL startup error | Check the database host, SSL mode and schema permissions. Confirm the correct environment file is being loaded. |
| Repeated airport clarification | Try a supported IATA code and check the geocoder response and search radius. |
| Results appear unrelated to the requested dates | Flight lookups currently use the route only. Inspect [the flight agent](agents/flight.py) and [provider adapter](tools/flight_tool.py) before adding filters. |

### Where to make changes

| Area | Files |
| --- | --- |
| Startup, middleware and endpoints | [server/](server/), [handlers/](handlers/) |
| Request and response contracts | [models/requests.py](models/requests.py), [models/responses.py](models/responses.py) |
| Conversation state and orchestration | [graph/state.py](graph/state.py), [logic/](logic/), [agents/](agents/) |
| Validation and follow-up questions | [gaurdrails/](gaurdrails/), [constants/](constants/), [agents/clarification.py](agents/clarification.py) |
| External searches and geocoding | [tools/](tools/), [services/](services/), [utils/](utils/) |

### Before exposing the API publicly

The current [router](server/router.py) allows all CORS origins, even though Compose passes `FRONTEND_ORIGINS`. The travel endpoint accepts caller-supplied thread IDs without an ownership check. Add authentication, enforce thread ownership and configure allowed origins before sharing a deployment across users. Account for conversation text and location data in checkpoint retention and provider access decisions.

### Itinerary timing and cost coverage

Each activity has a local `HH:MM` start, a required integer `duration_minutes` (1–1440) and an optional `transfer_minutes` buffer after the stop (default 0). The next stop can start exactly when the buffer ends. Ordinary activities and transfers must finish by midnight. The server assigns calendar dates from the departure date.

For overnight transport, supply both dates, local times and UTC offsets. For example, a departure at `2030-03-01T23:00:00+05:30` and arrival at `2030-03-02T07:00:00+04:00` take 570 minutes. The `overnight_transport` activity must be last on its departure day and arrive the next local day within the itinerary. The transfer buffer applies after arrival. Times come from the travel request and do not establish availability.

Activity `estimated_cost` uses `cost_scope` of `PER_GROUP` (default) or `PER_PERSON`. The server multiplies per-person costs by the combined adult, child and infant count. Use `group_cost` for totals. A null cost is unknown.

The response includes `itinerary.budget_assessment`. Decimal amounts are serialized as strings. Known costs are group estimates for listed activities, food and local transport. Unknown costs stay distinct from free activities. Requested flight and hotel prices remain unknown with the current providers. A transfer buffer supplies no fare. When costs are incomplete, `estimated_total_cost` is null. The assessment covers the listed scope only. An over-budget draft is rejected before publication. After failed attempts, inspect `itinerary_validation_errors` for field paths, codes and messages.

#### Optional venue checks

Set `TRIPBUDDY_VENUES_FILE` to a trusted local JSON file and restart the backend when it changes. This illustrative fixture shows the format.

```json
[
  {
    "destination": "Example City",
    "destination_aliases": ["Example Town"],
    "location": "Example Museum",
    "lat": 10.2,
    "lng": 75.3,
    "hours": {"2030-03-01": [["09:00", "12:00"], ["13:00", "17:00"]], "2030-03-02": []},
    "transfers": {"Example Park": 25}
  }
]
```

Use distinct venue names. Locations match case-insensitively and transfer keys use the next stop's exact location. A visit must fit inside one local opening interval. An empty list means closed. Missing dates or routes remain unchecked. Transfer values are minimum minutes for the specified direction. The server adds coordinates for unique matches and sets `hours_checked` and `transfer_checked` independently. Missing or invalid files leave these checks unavailable. No live venue or traffic service is called.

Each published activity has a `source_ids` list. A unique match in the venue catalog gets a snapshot-scoped ID referencing `itinerary.venue_sources`. This establishes the venue match only. Hours and transfer checks have separate flags. Unmatched stops and overnight travel have no venue references.
