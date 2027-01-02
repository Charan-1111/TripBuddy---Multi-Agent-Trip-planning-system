import asyncio
import os
import unittest
from unittest.mock import AsyncMock, patch

import httpx
from pydantic import ValidationError

from agents.itinerary import itinerary_agent
from gaurdrails.generation_errors import schema_issues
from gaurdrails.itinerary_validator import assess_budget
from models import TravelIntent, TripItinerary, TravelResponse
from services.schedule_evidence import Venue, check_schedule
from tests.test_evidence import INTENT, PLAN


def stop(time, duration, transfer=0, cost=0, location="Museum"):
    return dict(name="Visit", location=location, time=time, duration_minutes=duration,
                transfer_minutes=transfer, estimated_cost=cost)


def draft(*stops):
    return dict(PLAN, days=[dict(day=1, title="Visit", activities=list(stops))])


class ScheduleTests(unittest.TestCase):
    def test_conflicts(self):
        for start, code in [("08:59", "ACTIVITY_ORDER"), ("09:00", "ACTIVITY_ORDER"),
                            ("10:00", "ACTIVITY_OVERLAP"), ("12:19", "TRANSFER_GAP")]:
            with self.subTest(start=start), self.assertRaises(ValidationError) as caught:
                TripItinerary(**draft(stop("09:00", 180, 20), stop(start, 30)))
            issue = schema_issues(caught.exception)[0]
            self.assertEqual(issue.code, code)
            self.assertEqual(issue.field, "days.0.activities.1")

    def test_boundaries(self):
        TripItinerary(**draft(stop("09:00", 180, 20), stop("12:20", 60)))
        TripItinerary(**draft(stop("00:00", 1440)))
        TripItinerary(**draft(stop("23:59", 1)))
        for activity in (stop("23:59", 2), stop("23:59", 1, 1), stop("09:00", 0),
                         stop("09:00", True), stop("09:00", 5, -1), stop("09:00", 5, 1.2)):
            with self.assertRaises(ValidationError):
                TripItinerary(**draft(activity))

    def test_budget(self):
        intent = TravelIntent(**INTENT, total_budget=50, total_budget_scope="PER_PERSON")
        for cost, status in [(0, "WITHIN_ESTIMATED_BUDGET"), (None, "UNKNOWN"),
                             (100, "WITHIN_ESTIMATED_BUDGET"), (101, "OVER_BUDGET")]:
            plan = TripItinerary(**draft(stop("09:00", 20, cost=cost)))
            result = assess_budget(plan, intent)
            self.assertEqual(result.status, status)
            self.assertEqual(result.total_budget, 100)
            self.assertEqual("activity" in result.missing_categories, cost is None)
        intent.requested_services = ["flight", "hotel", "itinerary"]
        result = assess_budget(TripItinerary(**PLAN), intent)
        self.assertEqual(result.missing_categories, ["flight", "hotel"])
        self.assertEqual(result.status, "PARTIALLY_VERIFIED")

    @patch.dict(os.environ, TRIPBUDDY_VENUES_FILE="test")
    @patch("services.schedule_evidence.load_venues")
    def test_venue_evidence(self, loader):
        loader.return_value = [Venue(destination="Goa", location="Museum", lat=15, lng=74,
                                    hours={"2099-02-01": [("09:30", "17:00")]}, transfers={"Beach": 30})]
        intent = TravelIntent(**INTENT)
        plan = TripItinerary(**draft(stop("09:00", 60), stop("10:30", 20, location="Beach")))
        _, issues = check_schedule(plan, intent)
        self.assertEqual([e.code for e in issues], ["VENUE_CLOSED", "ROUTE_TOO_SHORT"])
        plan = TripItinerary(**draft(stop("09:30", 60, 30), stop("11:00", 20, location="Beach")))
        days, issues = check_schedule(plan, intent)
        self.assertFalse(issues)
        first = days[0]["activities"][0]
        self.assertTrue(first["hours_checked"] and first["transfer_checked"])
        self.assertEqual(first["lat"], 15)
        intent.destination = "Paris"
        self.assertEqual(check_schedule(plan, intent)[1][0].code, "VENUE_DESTINATION")

    @patch("gaurdrails.itinerary_validator.assess_budget", wraps=assess_budget)
    def test_budget_assessed_once(self, assess):
        with patch("agents.itinerary.structured_llm", ainvoke=AsyncMock(return_value=PLAN)):
            result = asyncio.run(itinerary_agent({"travel_intent": INTENT}))
        self.assertIsNotNone(result["itinerary"])
        assess.assert_called_once()

    def test_retries_and_response(self):
        bad = draft(stop("09:00", 180), stop("10:00", 15))
        with patch("agents.itinerary.structured_llm", ainvoke=AsyncMock(side_effect=[bad, PLAN])) as model:
            result = asyncio.run(itinerary_agent({"travel_intent": INTENT}))
        self.assertIn("previous one ends", model.ainvoke.call_args.args[0][1].content)
        response = TravelResponse(
            thread_id="x", answer="ok", travel_intent=INTENT, planning_status="COMPLETE",
            service_status={"itinerary": "SUCCESS"}, budget={"status": "NO_BUDGET", "currency": "INR", "known_subtotal": 100}, **result
        )
        self.assertEqual(str(response.itinerary.days[0].date), INTENT["departure_date"])
        self.assertEqual(response.itinerary.budget_assessment.status, "NO_BUDGET")

    @patch.dict(os.environ, TRIPBUDDY_VENUES_FILE="test")
    @patch("services.schedule_evidence.load_venues", side_effect=OSError)
    def test_missing_venue_file(self, loader):
        days, issues = check_schedule(TripItinerary(**PLAN), TravelIntent(**INTENT))
        self.assertFalse(issues)
        self.assertNotIn("lat", days[0]["activities"][0])

    @patch("services.generation.asyncio.sleep")
    def test_provider_failures(self, sleep):
        for status, count in [(401, 1), (429, 3), (503, 3)]:
            req = httpx.Request("POST", "https://example.org")
            error = httpx.HTTPStatusError("SECRET", request=req, response=httpx.Response(status))
            with patch("agents.itinerary.structured_llm", ainvoke=AsyncMock(side_effect=error)):
                result = asyncio.run(itinerary_agent({"travel_intent": INTENT}))
            self.assertEqual(result["llm_calls"], count)
            self.assertNotIn("SECRET", str(result))
            self.assertIsNone(result["itinerary"])
        self.assertEqual(sleep.call_count, 4)
