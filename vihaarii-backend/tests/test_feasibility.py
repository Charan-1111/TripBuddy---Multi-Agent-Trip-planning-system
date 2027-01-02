import asyncio
import os
import unittest
from unittest.mock import AsyncMock, patch

import httpx

from agents.itinerary import itinerary_agent
from gaurdrails.feasibility_validator import validate_time_windows
from models import TravelIntent, TripItinerary
from services.schedule_evidence import Venue
from tests.test_evidence import INTENT
from tools.routing_tool import RouteCache
from tests.test_schedule import draft, stop


def matrix(seconds=600.1):
    return httpx.Response(
        200,
        request=httpx.Request("GET", "https://example.org"),
        json={
            "code": "Ok",
            "durations": [[0, seconds], [300, 0]],
            "distances": [[0, 2000.1], [1000, 0]],
        },
    )


def trip(start="10:30"):
    return draft(
        stop("09:00", 60),
        stop(start, 30, location="Park"),
    )


class FeasibilityTests(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.dict(os.environ, {
            "TRIPBUDDY_DRIVING_TABLE_URL": "https://example.org/table/v1/driving",
            "ROUTE_BUFFER_MINUTES": "5",
        }))
        self.enterContext(patch(
            "services.schedule_evidence.configured_venues",
            return_value=[
                Venue(destination="Goa", location="Museum", lat=15, lng=73),
                Venue(destination="Goa", location="Park", lat=16, lng=74),
            ],
        ))
        self.model = self.enterContext(patch("agents.itinerary.structured_llm", ainvoke=AsyncMock()))
        self.get = self.enterContext(patch("tools.routing_tool.httpx.get"))
        self.get.return_value = matrix()
        self.state = {"travel_intent": INTENT}

    def test_shorter_order_preserves_endpoints(self):
        durations = [
            [0, 30, 10, 50],
            [30, 0, 30, 10],
            [10, 10, 0, 30],
            [50, 10, 30, 0],
        ]
        self.get.return_value = httpx.Response(
            200,
            request=httpx.Request("GET", "https://example.org"),
            json={"code": "Ok", "durations": durations, "distances": durations},
        )
        records = [
            {"attraction_id": f"V{n}", "lat": n, "lng": n}
            for n in range(4)
        ]
        cache = RouteCache("DRIVING", "test")
        cache.populate([{"activities": records}])
        self.assertEqual(cache.shorter_order(records), [1, 3, 2, 4])

    def test_repair_uses_existing_slack_and_rounds_up(self):
        self.model.ainvoke.return_value = trip()
        plan = asyncio.run(itinerary_agent(self.state))["itinerary"]
        self.assertIn("73.0,15.0;74.0,16.0", self.get.call_args.args[0])
        first, last = plan["days"][0]["activities"]
        self.assertEqual(first["transfer_minutes"], 16)
        self.assertEqual(last["time"], "10:30")
        self.assertEqual(first["route_to_next"]["duration_seconds"], 601)
        self.assertEqual(first["route_to_next"]["distance_meters"], 2001)
        self.assertFalse(first["route_to_next"]["traffic_considered"])
        self.assertEqual(last["verification"]["transfer"], "NOT_APPLICABLE")
        self.assertEqual(plan["feasibility"]["routes_checked"], 1)
        self.assertIn("local_transport", plan["budget_assessment"]["missing_categories"])

    def test_retry_reuses_directional_matrix(self):
        reverse = draft(stop("09:00", 60, location="Park"), stop("10:10", 30))
        self.model.ainvoke.side_effect = [trip("10:10"), reverse]
        result = asyncio.run(itinerary_agent(self.state))
        self.get.assert_called_once()
        self.assertEqual(result["llm_calls"], 2)
        record = result["itinerary"]["days"][0]["activities"][0]
        self.assertEqual(record["route_to_next"]["duration_seconds"], 300)

    def test_impossible_schedule_not_published(self):
        self.model.ainvoke.return_value = trip("10:15")
        result = asyncio.run(itinerary_agent(self.state))
        self.assertIsNone(result["itinerary"])
        self.assertEqual(
            result["itinerary_validation_errors"][0]["code"],
            "INSUFFICIENT_TRANSFER_TIME",
        )
        self.get.assert_called_once()

    def test_unavailable_routes_and_new_turn(self):
        self.model.ainvoke.return_value = trip()
        self.get.side_effect = [httpx.ReadTimeout("secret"), matrix(None), matrix(-1)]
        for _ in range(3):
            plan = asyncio.run(itinerary_agent(self.state))["itinerary"]
            issues = plan["feasibility"]["issues"]
            self.assertIn("ROUTE_UNKNOWN", [i["code"] for i in issues])
            self.assertEqual(plan["feasibility"]["routes_checked"], 0)
        self.assertEqual(self.get.call_count, 3)

    def test_local_checks_before_provider(self):
        self.model.ainvoke.return_value = trip()
        state = {"travel_intent": dict(
            INTENT, arrival_time="08:30", arrival_buffer_minutes=31,
            departure_time="12:00", departure_buffer_minutes=61,
        )}
        result = asyncio.run(itinerary_agent(state))
        self.get.assert_not_called()
        self.assertEqual(
            [issue["code"] for issue in result["itinerary_validation_errors"]],
            ["BEFORE_ARRIVAL", "DEPARTURE_CONFLICT"],
        )

    def test_hotel_deadlines(self):
        plan = TripItinerary(**draft(
            dict(stop("09:00", 30), category="hotel_check_in"),
            dict(stop("10:30", 30), category="hotel_check_out"),
        ))
        intent = TravelIntent(**INTENT, hotel_check_in="09:01", hotel_check_out="10:59")
        self.assertEqual(
            [issue.code for issue in validate_time_windows(plan, intent)],
            ["EARLY_CHECK_IN", "LATE_CHECK_OUT"],
        )
        intent.hotel_check_in = "09:00"
        intent.hotel_check_out = "11:00"
        self.assertFalse(validate_time_windows(plan, intent))
