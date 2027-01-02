import unittest

from pydantic import ValidationError

from models import TravelIntent, TripItinerary
from models.evidence import TravelEvidence
from models.expense import ProviderPrice
from services.expense_reconciliation import assess_budget, reconcile_expenses
from tests.test_evidence import INTENT, PLAN
from tests.test_schedule import draft, stop


class ExpenseTests(unittest.TestCase):
    def setUp(self):
        self.intent = TravelIntent(**dict(
            INTENT, return_date="2099-02-03", rooms=2, currency="INR",
            requested_services=["flight", "hotel", "itinerary"], total_budget=25000,
            total_budget_scope="PER_GROUP",
        ))
        self.plan = TripItinerary(**draft(
            dict(stop("09:00", 30, cost=2000), category="food", cost_scope="PER_PERSON"),
            stop("10:00", 30, cost=3000),
            dict(stop("11:00", 30, cost=2000), category="local_transport"),
        ))
        self.flight = ProviderPrice(
            provider="test", source_id="trip:P1", category="flight", currency="INR",
            amount=6000, cost_scope="PER_PERSON", pricing_basis="ONE_TIME",
        )
        self.hotel = ProviderPrice(
            provider="test", source_id="trip:P2", category="hotel", currency="INR",
            amount=2000, cost_scope="PER_ROOM", pricing_basis="PER_NIGHT",
        )

    def test_group_reconciliation(self):
        result = assess_budget(self.plan, self.intent, (self.flight, self.hotel))
        self.assertEqual(result.status, "OVER_BUDGET")
        self.assertEqual(result.verified_cost, 20000)
        self.assertEqual(result.estimated_cost, 9000)
        self.assertEqual(result.known_cost, 29000)
        self.assertEqual(result.budget_exceeded_by, 4000)
        self.assertEqual(result.category_costs["hotel"], 8000)
        self.assertEqual(result.expenses[-1].source_id, "trip:P2")

    def test_missing_fare_and_rooms(self):
        self.intent.flight_budget = 5000
        result = assess_budget(self.plan, self.intent, (self.hotel,))
        self.assertEqual(result.known_cost, 17000)
        self.assertEqual(result.status, "PARTIALLY_VERIFIED")
        self.assertIsNone(result.remaining_budget)
        self.assertEqual(result.missing_categories, ["flight"])
        self.intent.rooms = None
        result = assess_budget(self.plan, self.intent, (self.hotel,))
        self.assertEqual(result.missing_categories, ["flight", "hotel"])

    def test_total_stay_and_verified_only(self):
        hotel = self.hotel.model_copy(update={"cost_scope": "PER_GROUP", "pricing_basis": "TOTAL_STAY"})
        result = assess_budget(self.plan, self.intent, (self.flight, hotel))
        self.assertEqual(result.remaining_budget, 2000)
        self.assertEqual(result.status, "WITHIN_ESTIMATED_BUDGET")
        verified = reconcile_expenses(result.expenses[-2:], "INR", result.total_budget)
        self.assertEqual(verified.status, "WITHIN_VERIFIED_BUDGET")
        self.assertEqual(verified.remaining_budget, 11000)

    def test_invalid_prices_and_generated_totals(self):
        with self.assertRaises(ValueError):
            assess_budget(self.plan, self.intent, (self.hotel.model_copy(update={"currency": "USD"}),))
        with self.assertRaises(ValidationError):
            TravelEvidence(snapshot_id="other", selected_prices=(self.hotel,))
        with self.assertRaises(ValidationError):
            ProviderPrice(**dict(self.flight.model_dump(), provider="aviationstack"))
        with self.assertRaises(ValidationError):
            TripItinerary(**PLAN, estimated_total_cost=1)
