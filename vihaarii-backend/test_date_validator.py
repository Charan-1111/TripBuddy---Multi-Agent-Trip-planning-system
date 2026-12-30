import os
import unittest
from datetime import date, timedelta

from graph import TravelState
from agents.clarification import clarification_agent
from gaurdrails import validate_travel_intent


class DateValidationTests(unittest.TestCase):
    def validate(self, services, days, **fields):
        start = date.today() + timedelta(days=10)
        intent = dict(destination="Goa", origin="Delhi", adults=2,
                      requested_services=services, departure_date=start,
                      return_date=start + timedelta(days=days - 1) if days is not None else None)
        intent.update(fields)
        return validate_travel_intent(TravelState(travel_intent=intent))

    def test_inclusive_limit(self):
        limit = int(os.getenv("MAX_ITINERARY_DAYS", "30"))
        self.assertEqual(self.validate(["itinerary"], limit)["missing_fields"], [])
        result = self.validate(["flight", "hotel", "itinerary"], limit + 1)
        self.assertEqual(result["missing_fields"], ["itinerary_duration_exceeded"])
        self.assertTrue(result["clarification_required"])
        self.assertIn(str(limit), clarification_agent(result)["clarification_message"])

    def test_other_services(self):
        self.assertEqual(self.validate(["flight", "hotel"], 365)["missing_fields"], [])
        self.assertEqual(self.validate(["flight"], None, trip_type="ONE_WAY")["missing_fields"], [])
        self.assertEqual(self.validate(["hotel"], 1)["missing_fields"], ["invalid_hotel_dates"])

    def test_missing_and_reversed_dates(self):
        self.assertEqual(self.validate(["itinerary"], None, departure_date=None)["missing_fields"],
                         ["departure_date", "return_date"])
        self.assertEqual(self.validate(["itinerary"], 0)["missing_fields"], ["invalid_return_date"])
        self.assertEqual(self.validate(["flight"], None, trip_type="ROUND_TRIP")["missing_fields"],
                         ["return_date"])
