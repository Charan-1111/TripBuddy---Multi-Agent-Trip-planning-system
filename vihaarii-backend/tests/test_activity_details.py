import asyncio
from decimal import Decimal
from unittest import TestCase
from unittest.mock import AsyncMock, patch

from pydantic import ValidationError

from agents.itinerary import itinerary_agent
from gaurdrails.itinerary_validator import validate_itinerary_requirements
from models import TravelIntent, TripItinerary
from models.travels import OvernightTransport, PublishedItinerary
from services.schedule_evidence import Venue
from tests.test_evidence import INTENT
from tests.test_schedule import draft, stop


LEG = {
    "departure": "2099-02-01T23:00:00+05:30",
    "arrival": "2099-02-02T07:00:00+04:00",
}


def crossing(next_start="07:30"):
    ride = stop("23:00", 570, transfer=30, location="Station")
    ride.update(category="overnight_transport", overnight=LEG)
    plan = draft(ride)
    plan["duration_days"] = 2
    plan["days"].append({
        "day": 2,
        "title": "Arrival",
        "activities": [stop(next_start, 60)],
    })
    return plan


class ActivityDetailsTests(TestCase):
    def test_decimal_costs_and_scope(self):
        ticket = stop("09:00", 30, cost="0.10")
        ticket["cost_scope"] = "PER_PERSON"
        plan = draft(ticket, stop("10:00", 30, cost="0.20"))
        intent = dict(INTENT, children=1, infants=1)

        with patch("agents.itinerary.structured_llm", ainvoke=AsyncMock(return_value=plan)):
            output = asyncio.run(itinerary_agent({"travel_intent": intent}))["itinerary"]

        first = output["days"][0]["activities"][0]
        self.assertEqual(first["estimated_cost"], "0.10")
        self.assertEqual(first["group_cost"], "0.40")
        self.assertEqual(output["estimated_total_cost"], "0.60")

        intent.update(total_budget="0.59", total_budget_scope="PER_GROUP")
        result = validate_itinerary_requirements(
            TripItinerary(**plan), TravelIntent(**intent)
        )
        self.assertEqual(result.budget_assessment.known_cost, Decimal("0.60"))
        self.assertEqual(result.errors[0].code, "OVER_BUDGET")

    def test_overnight_crossing(self):
        intent = TravelIntent(**dict(
            INTENT, return_date="2099-02-02", overnight_transports=[LEG]
        ))
        plan = TripItinerary(**crossing())
        self.assertFalse(validate_itinerary_requirements(plan, intent).errors)

        intent.overnight_transports = None
        errors = validate_itinerary_requirements(plan, intent).errors
        self.assertEqual(errors[0].code, "TRANSPORT_MISMATCH")

        with self.assertRaises(ValidationError):
            TripItinerary(**crossing("07:29"))

        bad = crossing()
        bad["days"][0]["activities"][0]["duration_minutes"] = 480
        with self.assertRaises(ValidationError):
            TripItinerary(**bad)

    def test_invalid_timestamps(self):
        for arrival in (
            "2099-02-02T07:00:00",
            "2099-02-01T23:50:00+05:30",
            "2099-02-02T00:30:00+10:00",
        ):
            with self.subTest(arrival=arrival), self.assertRaises(ValidationError):
                OvernightTransport(**dict(LEG, arrival=arrival))

    @patch("services.schedule_evidence.configured_venues")
    def test_only_application_can_bind_sources(self, catalog):
        catalog.return_value = [
            Venue(destination="Goa", location="Museum", lat=15, lng=74)
        ]
        plan = draft(stop("10:00", 60), stop("11:00", 60, location="Park"))
        with patch("agents.itinerary.structured_llm", ainvoke=AsyncMock(return_value=plan)):
            output = asyncio.run(itinerary_agent({"travel_intent": INTENT}))["itinerary"]

        museum, park = output["days"][0]["activities"]
        source_id, = museum["source_ids"]
        self.assertEqual(output["venue_sources"][source_id]["location"], "Museum")
        self.assertEqual(park["source_ids"], [])

        park["source_ids"] = [source_id]
        with self.assertRaises(ValidationError):
            PublishedItinerary.model_validate(output)

        plan["days"][0]["activities"][0]["source_ids"] = [source_id]
        with self.assertRaises(ValidationError):
            TripItinerary.model_validate(plan)
