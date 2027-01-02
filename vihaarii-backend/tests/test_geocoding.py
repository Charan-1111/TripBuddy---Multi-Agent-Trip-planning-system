import os
import unittest
from unittest.mock import AsyncMock, patch

import httpx
from langgraph.checkpoint.memory import InMemorySaver
from pydantic import ValidationError

from graph import build_travel_agent
from logic import run_travel_agent
from models import AirportData, GeocodingResult, TravelIntent
from services import LocationResolver
from utils import forward_geocoding as geo


SALEM = {
    "lat": "11.66", "lon": "78.14", "display_name": "Salem, Tamil Nadu, India",
    "address": {"city": "Salem", "state": "Tamil Nadu", "country": "India", "country_code": "in"},
    "importance": 0.3,
}
OREGON = {
    "lat": "44.94", "lon": "-123.03", "display_name": "Salem, Oregon, United States",
    "address": {"city": "Salem", "state": "Oregon", "country": "United States", "country_code": "us"},
    "importance": 0.9,
}
AIRPORTS = [
    AirportData("HYD", "Hyderabad", "Hyderabad", "IN", 17.24, 78.43, "large_airport"),
    AirportData("SXV", "Salem", "Salem", "IN", 11.78, 78.06, "medium_airport"),
    AirportData("SLE", "Salem", "Salem", "US", 44.9, -123.0, "medium_airport"),
]


class GeocodingTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.enterContext(patch.dict(os.environ, LANGSMITH_TRACING="false", LANGCHAIN_TRACING_V2="false"))
        self.enterContext(patch.object(geo, "LOCATION_API", "https://example.org/search"))
        self.payload = [SALEM, OREGON]
        self.client = await self.enterAsyncContext(httpx.AsyncClient(
            transport=httpx.MockTransport(lambda request: httpx.Response(200, json=self.payload))
        ))
        self.resolver = LocationResolver(AIRPORTS, self.client)

    def test_invalid_records(self):
        for record in [None, [], {}, dict(SALEM, lon=True), dict(SALEM, lat="nan"),
                       dict(SALEM, lon="inf"), dict(SALEM, lat=91), dict(SALEM, lon=-181),
                       dict(SALEM, display_name=" "), dict(SALEM, address={"country_code": "12"})]:
            with self.assertRaises(ValidationError):
                GeocodingResult.model_validate(record)

    async def test_outcomes(self):
        for payload, status in [({}, "FAILED"), ([], "NO_RESULTS"), ([{}], "FAILED"),
                                ([SALEM, None], "PARTIAL_SUCCESS"), ([SALEM], "SUCCESS")]:
            self.payload = payload
            result = await geo.get_geolocation_for_provided_place(self.client, "Salem")
            self.assertEqual(result.status, status)
        self.payload = [SALEM, None]
        self.assertEqual((await self.resolver.resolve_place("Salem")).status, "AMBIGUOUS")

    async def test_provider_errors(self):
        for status, code in [(200, "INVALID_RESPONSE"), (403, "PROVIDER_ACCESS_DENIED"),
                             (429, "RATE_LIMITED"), (503, "PROVIDER_UNAVAILABLE")]:
            request = httpx.Request("GET", geo.LOCATION_API)
            response = httpx.Response(status, request=request, text="not JSON")
            with patch.object(self.client, "get", return_value=response):
                resolution = await self.resolver.resolve_place("Salem")
                self.assertEqual(resolution.status, "PROVIDER_FAILED")
                self.assertEqual(resolution.errors[0].code, code)

    async def test_matching(self):
        for country, region, expected in [(None, None, "AMBIGUOUS"), ("IN", None, "RESOLVED"),
                                          ("US", "oregon", "RESOLVED"), ("US", "Texas", "NOT_FOUND")]:
            result = await self.resolver.resolve_place("Salem", country, region)
            self.assertEqual(result.status, expected)
        self.payload = [SALEM, SALEM]
        self.assertEqual((await self.resolver.resolve_place("Salem")).status, "RESOLVED")
        self.assertEqual((await self.resolver.resolve_place("Seattle")).status, "AMBIGUOUS")

    async def test_tokyo_japan_resolves_localized_prefecture(self):
        tokyo = {
            "lat": 35.69, "lon": 139.69, "display_name": "東京都, 日本",
            "addresstype": "state", "address": {"country_code": "jp"},
            "namedetails": {"name:en": "Tokyo"},
        }
        self.payload = [tokyo]
        airports = [
            AirportData("HND", "Haneda", "Tokyo", "JP", 35.55, 139.78, "large_airport"),
            AirportData("BOM", "Mumbai", "Mumbai", "IN", 19.09, 72.87, "large_airport"),
        ]
        resolver = LocationResolver(airports, self.client)
        result = await resolver.resolve({"travel_intent": {
            "origin": "BOM", "destination": "Tokyo", "destination_country_code": "JP",
        }})
        self.assertFalse(result["clarification_required"])
        self.assertEqual(result["destination_iata"], "HND")

        for payload in (
            [tokyo, None],
            [tokyo, dict(tokyo, lat=35.8)],
            [dict(tokyo, addresstype="station")],
            [dict(tokyo, namedetails=None)],
        ):
            self.payload = payload
            match = await resolver.resolve_place("Tokyo", "JP")
            self.assertEqual(match.status, "AMBIGUOUS")

    async def test_region_requires_matching_airport_city_and_country(self):
        self.payload = [dict(SALEM, addresstype="administrative")]
        match = await self.resolver.resolve_place("Salem")
        self.assertEqual(match.status, "RESOLVED")

        self.payload = [dict(SALEM, addresstype="state", display_name="Tamil Nadu, India")]
        match = await self.resolver.resolve_place("Tamil Nadu")
        self.assertEqual(match.status, "AMBIGUOUS")

        self.payload = [dict(SALEM, addresstype="state", address={"country_code": "us"})]
        match = await self.resolver.resolve_place("Salem")
        self.assertEqual(match.status, "AMBIGUOUS")

    async def test_localized_city_matches_english_name(self):
        self.payload = [{
            "lat": 48.14, "lon": 11.58, "display_name": "München, Deutschland",
            "addresstype": "city", "address": {"country_code": "de"},
            "namedetails": {"name:en": "Munich"},
        }]
        match = await self.resolver.resolve_place("Munich", "DE")
        self.assertEqual(match.status, "RESOLVED")

    async def test_direct_airports_and_radius(self):
        self.payload = {}
        state = {"travel_intent": {"origin": "hyd", "destination": "SXV"}}
        self.assertEqual((await self.resolver.resolve(state))["origin_iatas"], ["HYD"])
        self.payload = [dict(SALEM, lat=0, lon=0)]
        state["travel_intent"]["destination"] = "Salem"
        self.assertEqual((await self.resolver.resolve(state))["missing_fields"], ["destination_airport"])
        self.payload = []
        self.assertEqual((await self.resolver.resolve(state))["missing_fields"], ["destination_not_found"])

    def make_graph(self, services):
        intent = TravelIntent(origin="HYD", destination="Salem", adults=2,
                              departure_date="2099-01-01", return_date="2099-01-03",
                              requested_services=services)
        self.extract = self.enterContext(patch("agents.travel_intent.extract_travel_intent", return_value=intent))
        self.flight = self.enterContext(patch("graph.builder.FlightAgent.flight_agent", new=AsyncMock(return_value={})))
        self.hotel = self.enterContext(patch("graph.builder.hotel_agent", return_value={}))
        self.itinerary = self.enterContext(patch("graph.builder.itinerary_agent", return_value={}))
        return build_travel_agent(AIRPORTS, self.client, InMemorySaver())

    async def test_checkpoint_and_selection(self):
        graph = self.make_graph(["flight"])
        for reply in ("2", "Tamil Nadu", "the one in India"):
            initial = await run_travel_agent(graph, "fly to Salem")
            self.assertIn("2. Salem, Tamil Nadu", initial["answer"])
            thread = initial["thread_id"]
            retry = await run_travel_agent(graph, "9", thread_id=thread)
            self.assertEqual(initial["answer"], retry["answer"])
            final = await run_travel_agent(graph, reply, thread_id=thread)
            self.assertEqual(final["travel_intent"]["destination_country_code"], "IN")
            self.assertEqual(self.flight.call_args.args[0]["destination_iata"], "SXV")
        self.assertEqual(self.extract.call_count, 3)
        self.extract.return_value = TravelIntent(destination="SLE")
        changed = await run_travel_agent(graph, "Actually SLE", thread_id=thread)
        self.assertIsNone(changed["travel_intent"]["destination_country_code"])
        self.assertEqual(self.flight.call_args.args[0]["confirmed_locations"], {})

    async def test_outage_skips_only_flights(self):
        graph = self.make_graph(["flight", "hotel", "itinerary"])
        with patch.object(self.client, "get", side_effect=httpx.ReadTimeout("timeout")):
            result = await run_travel_agent(graph, "plan a trip")
        self.assertFalse(result["clarification_required"])
        self.assertEqual(result["flight_results"]["errors"][0]["code"], "PROVIDER_TIMEOUT")
        self.flight.assert_not_called()
        self.hotel.assert_called_once()
        self.itinerary.assert_called_once()

    async def test_flight_only_outage(self):
        graph = self.make_graph(["flight"])
        self.payload = None
        result = await run_travel_agent(graph, "fly")
        self.assertEqual(result["flight_results"]["status"], "FAILED")
        self.assertIn("verify the location", result["answer"])
