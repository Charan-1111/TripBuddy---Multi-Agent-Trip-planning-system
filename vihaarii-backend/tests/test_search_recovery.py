import time
import unittest
from unittest.mock import patch

from langsmith import tracing_context
from graph import builder
from models.flight import FlightProviderResult
from models.hotel import HotelSearchResult
from models.provider import ProviderError, ProviderResult


class SearchRecoveryTests(unittest.IsolatedAsyncioTestCase):
    async def run_search(self, budget=55, flight_failure=False, code="NETWORK_ERROR"):
        error = ProviderError(code=code, message="private provider details")
        failed = ProviderResult[HotelSearchResult](provider="tavily", status="FAILED", errors=[error])
        empty = ProviderResult[HotelSearchResult](provider="tavily", status="NO_RESULTS")
        flight = FlightProviderResult(
            provider="aviationstack", data_type="FLIGHT_STATUS",
            status="FAILED" if flight_failure else "NO_RESULTS",
            errors=[error] if flight_failure else [],
        )
        def noop(state):
            return {}

        with (
            tracing_context(enabled=False),
            patch.multiple(builder, travel_intent_agent=noop, validate_travel_intent=noop,
                           final_agent=noop, validate_response=noop),
            patch.object(builder, "LocationResolver") as resolver,
            patch.object(builder, "normalize_searches", wraps=builder.normalize_searches) as normalize,
            patch("agents.flight.search_flights", return_value=flight) as flights,
            patch("agents.hotel.tavily_search", side_effect=[failed, empty]) as hotels,
            self.assertLogs("tripbuddy.planning", level="INFO") as logs,
        ):
            resolver.return_value.resolve = noop
            graph = builder.build_travel_agent([], None)
            result = await graph.ainvoke({
                "request_id": "test", "request_deadline": time.monotonic() + budget,
                "travel_intent": {"destination": "Goa", "requested_services": ["flight", "hotel"]},
                "origin_iatas": ["DEL"], "destination_iata": "GOI",
                "flight_attempts": 0, "hotel_attempts": 0,
            })
        normalize.assert_called_once()
        self.assertEqual(flights.call_count, result["flight_attempts"])
        self.assertEqual(hotels.call_count, result["hotel_attempts"])
        self.assertNotIn("private provider details", str(logs.output))
        return result, "\n".join(logs.output)

    async def test_only_retry_failed_branch(self):
        result, logs = await self.run_search()
        self.assertEqual((result["flight_attempts"], result["hotel_attempts"]), (1, 2))
        self.assertEqual(result["travel_evidence"]["hotel_status"], "NO_RESULTS")
        self.assertIn("stage=hotel_agent attempt=1 status=FAILED", logs)
        self.assertIn("stage=hotel_agent attempt=2 status=SUCCESS", logs)
        self.assertEqual(logs.count("metric=search_attempts_total"), 3)

    async def test_parallel_retries_stop_at_cap(self):
        result, _ = await self.run_search(flight_failure=True)
        self.assertEqual((result["flight_attempts"], result["hotel_attempts"]), (2, 2))
        self.assertEqual(result["travel_evidence"]["flight_status"], "FAILED")

    async def test_deadline_and_permanent_failure(self):
        for options in ({"budget": 5}, {"code": "AUTHENTICATION_FAILED"}):
            with self.subTest(options=options):
                result, _ = await self.run_search(**options)
                self.assertEqual(result["hotel_attempts"], 1)
                self.assertEqual(result["travel_evidence"]["hotel_status"], "FAILED")
