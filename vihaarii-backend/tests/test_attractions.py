import asyncio
import json
import os
import unittest
from unittest.mock import AsyncMock, patch

import httpx

from agents.itinerary import itinerary_agent
from services.schedule_evidence import Venue
from tests.test_evidence import INTENT
from tests.test_schedule import draft, stop


class AttractionTests(unittest.TestCase):
    def setUp(self):
        self.catalog = self.enterContext(
            patch("services.schedule_evidence.configured_venues", return_value=[])
        )
        self.model = self.enterContext(patch("agents.itinerary.structured_llm", ainvoke=AsyncMock()))
        self.enterContext(patch.dict(os.environ, TRIPBUDDY_ATTRACTIONS_URL=""))
        self.state = {
            "travel_intent": dict(INTENT, travel_pace="RELAXED"),
            "travel_evidence": {"snapshot_id": "a" * 32},
        }
        self.venue = dict(
            location="Museum", destination="Goa", lat=15, lng=74,
            category="museum", provider_place_id="museum-1",
        )

    def test_lookup_once_and_retry_verified_minimum(self):
        os.environ["TRIPBUDDY_ATTRACTIONS_URL"] = "https://example.org/places"
        records = [
            None,
            dict(self.venue, destination="London"),
            dict(self.venue, minimum_verified=True, minimum_visit_minutes=60),
        ]
        response = httpx.Response(
            200, json=records, request=httpx.Request("GET", "https://example.org")
        )
        source = "a" * 32 + ":V1"
        self.model.ainvoke.side_effect = [
            draft(dict(stop("09:00", minutes), attraction_id=source))
            for minutes in (20, 60)
        ]

        with patch("tools.attraction_tool.httpx.get", return_value=response) as get:
            result = asyncio.run(itinerary_agent(self.state))

        get.assert_called_once()
        first, retry = self.model.ainvoke.call_args_list
        evidence = json.loads(first.args[0][1].content)["planning_evidence"]
        self.assertEqual([a["source_id"] for a in evidence["attractions"]], [source])
        self.assertIn("at least 60 minutes", retry.args[0][1].content)
        plan = result["itinerary"]
        activity = plan["days"][0]["activities"][0]
        self.assertEqual(activity["duration_status"], "MINIMUM_CHECKED")
        self.assertEqual(activity["lat"], 15)
        self.assertEqual(plan["venue_sources"][source]["provider"], "attraction_feed")

    def test_reject_wrong_location_or_stale_reference(self):
        self.catalog.return_value = [Venue(**self.venue)]
        for source, name in [("old:V1", "Museum"), ("a" * 32 + ":V1", "Fort")]:
            self.model.ainvoke.return_value = draft(
                dict(stop("09:00", 90, location=name), attraction_id=source)
            )
            result = asyncio.run(itinerary_agent(self.state))
            self.assertIsNone(result["itinerary"])
            self.assertEqual(result["itinerary_validation_errors"][0]["code"], "INVALID_ATTRACTION")

    def test_recommendation_is_advisory(self):
        self.catalog.return_value = [
            Venue(**self.venue, recommended_visit_minutes=95)
        ]
        self.model.ainvoke.return_value = draft(stop("09:00", 5))
        result = asyncio.run(itinerary_agent(self.state))
        self.assertEqual(result["llm_calls"], 1)
        visit = result["itinerary"]["days"][0]["activities"][0]
        self.assertIn("95 minutes", visit["duration_warning"])
        self.assertEqual(visit["duration_status"], "ESTIMATED")

    def test_unavailable_feed_allows_uncited_activities(self):
        os.environ["TRIPBUDDY_ATTRACTIONS_URL"] = "https://example.org/places"
        self.model.ainvoke.return_value = draft(
            dict(stop("09:00", 15), category="museum"),
            dict(stop("12:00", 30, location="Hotel"), category="rest"),
        )
        with patch("tools.attraction_tool.httpx.get", side_effect=httpx.ReadTimeout("timeout")):
            result = asyncio.run(itinerary_agent(self.state))
        visit, rest = result["itinerary"]["days"][0]["activities"]
        self.assertEqual(visit["suggested_visit_minutes"], 78)
        self.assertEqual(rest["duration_status"], "UNVERIFIED")
        self.assertEqual(rest["source_ids"], [])
