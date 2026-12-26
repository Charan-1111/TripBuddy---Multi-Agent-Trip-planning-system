import unittest
from unittest.mock import patch

import httpx

from tools import flight_tool

# Reduced /flights example using the fields listed at https://aviationstack.com/devtools/
FLIGHT = {
    "flight_status": "scheduled",
    "airline": {"name": "Example Airline"},
    "flight": {"iata": "AB123"},
    "departure": {"iata": "DEL", "scheduled": "2027-01-01T10:00:00+05:30"},
    "arrival": {"iata": "DXB", "scheduled": "2027-01-01T12:00:00+04:00"},
}


class FlightToolTests(unittest.IsolatedAsyncioTestCase):
    async def search(self, payload, limit=10):
        transport = httpx.MockTransport(lambda request: httpx.Response(200, json=payload))
        with patch.object(flight_tool, "API_KEY", "test"):
            async with httpx.AsyncClient(transport=transport) as client:
                return await flight_tool.search_flights(["DEL"], "DXB", client, limit)

    async def test_invalid_records_do_not_displace_valid_results(self):
        invalid = [
            None, "record", [], 42,
            dict(FLIGHT, airline="Example Airline"),
            dict(FLIGHT, flight=["AB123"]),
            dict(FLIGHT, arrival="DXB"),
            dict(FLIGHT, departure=[]),
            dict(FLIGHT, flight_status="unknown"),
            dict(FLIGHT, departure=dict(FLIGHT["departure"], iata="HYD")),
            dict(FLIGHT, arrival=dict(FLIGHT["arrival"], iata="GOI")),
            dict(FLIGHT, departure={"iata": "DEL"}),
            dict(FLIGHT, arrival={"iata": "DXB", "scheduled": "2027-01-01T12:00:00"}),
            dict(FLIGHT, arrival={"iata": "DXB", "scheduled": "2027-01-01T11:00:00+07:00"}),
        ]
        result = await self.search({"data": invalid + [FLIGHT]}, limit=1)
        self.assertEqual(result.status, "PARTIAL_SUCCESS")
        self.assertEqual(len(result.errors), len(invalid))
        self.assertTrue(all(e.code == "INVALID_FLIGHT_DATA" for e in result.errors))
        self.assertEqual([f.status for f in result.results], ["scheduled"])

    async def test_duplicate_does_not_hide_another_flight(self):
        other = dict(FLIGHT, flight={"iata": "AB456"})
        result = await self.search({"data": [FLIGHT, FLIGHT, other]}, limit=2)
        self.assertEqual(result.status, "SUCCESS")
        self.assertEqual([f.flight_number for f in result.results], ["AB123", "AB456"])

    async def test_invalid_and_empty_are_distinct(self):
        nested = dict(FLIGHT, flight={"iata": "AB123", "flight_status": "scheduled"})
        del nested["flight_status"]
        for payload in ({}, {"data": [nested]}, {"data": "bad"}):
            with self.subTest(payload=payload):
                result = await self.search(payload)
                self.assertEqual(result.status, "FAILED")
                self.assertEqual(result.results, [])
        self.assertEqual((await self.search({"data": []})).status, "NO_RESULTS")
