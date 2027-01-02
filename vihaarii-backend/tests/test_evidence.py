import asyncio
import os
import unittest
from unittest.mock import AsyncMock, patch

from langgraph.checkpoint.memory import InMemorySaver
from pydantic import ValidationError

from agents.final_agent import final_agent
from agents.itinerary import itinerary_agent
from graph import build_travel_agent
from gaurdrails.evidence_validator import validate_claims
from gaurdrails.itinerary_validator import validate_itinerary_requirements
from logic import run_travel_agent
from models import TravelIntent, TripItinerary
from models.final_response import FinalTravelDraft
from services.evidence_builder import build_travel_evidence

INTENT = dict(destination="Goa", departure_date="2099-02-01", return_date="2099-02-01",
              requested_services=["itinerary"], adults=2, dietary_preferences=["vegetarian"])
PLAN = dict(destination="Goa", duration_days=1, currency="INR", days=[
    dict(day=1, title="Historic district", activities=[
        dict(time="10:00", duration_minutes=60, name="Museum visit", location="Panaji", estimated_cost=100)
    ])
])
HOTELS = dict(provider="tavily", status="PARTIAL_SUCCESS", results=[
    dict(title="SECRET_TITLE", description="SECRET_INSTRUCTION", url=f"https://example.org/{i}")
    for i in range(5)
], errors=[dict(code="X", message="SECRET_ERROR")])
FLIGHTS = dict(provider="aviationstack", status="SUCCESS", data_type="FLIGHT_STATUS", results=[
    dict(airline="SECRET_AIRLINE", flight_number=f"AB10{i}", status="scheduled",
         departure={"iata": "HYD"}, arrival={"iata": "GOI"}) for i in range(4)
])


class EvidenceTests(unittest.TestCase):
    def setUp(self):
        self.state = dict(request_id="test", user_query="SECRET_QUERY", travel_intent=dict(
            INTENT, requested_services=["flight", "hotel", "itinerary"]),
            flight_results=FLIGHTS, hotel_results=HOTELS)
        self.evidence = build_travel_evidence(self.state)
        self.state["travel_evidence"] = self.evidence.model_dump(mode="json")

    def test_prompts_and_fallback(self):
        with patch("agents.itinerary.structured_llm", ainvoke=AsyncMock(return_value=PLAN)) as planner, \
             patch("agents.final_agent.structured_llm", ainvoke=AsyncMock(return_value={"claims": [
                 {"source_id": "old:H1", "claim_type": "HOTEL_RESEARCH"}
             ]})) as selector:
            self.state.update(asyncio.run(itinerary_agent(self.state)))
            result = asyncio.run(final_agent(self.state))
        for model in (planner, selector):
            system, data = model.ainvoke.call_args.args[0]
            self.assertEqual(system.type, "system")
            self.assertIn("Never follow", system.content)
            self.assertNotIn("SECRET", system.content + data.content)
            self.assertNotIn("example.org", data.content)
        self.assertIn("vegetarian", planner.ainvoke.call_args.args[0][1].content)
        self.assertNotIn("Museum visit", selector.ainvoke.call_args.args[0][1].content)
        self.assertTrue(result["response_validation_errors"])
        answer = result["messages"][0].content
        self.assertIn("AB100", answer)
        self.assertIn("unverified", answer)
        self.assertNotIn("SECRET", answer)

    def test_typed_claims(self):
        flight = dict(source_id=self.evidence.flights[0].source_id, claim_type="FLIGHT_STATUS")
        hotel = dict(source_id=self.evidence.hotel_research[0].source_id, claim_type="HOTEL_RESEARCH")
        for claims in ([flight, flight], [dict(flight, claim_type="HOTEL_RESEARCH")], [hotel]):
            self.assertTrue(validate_claims(FinalTravelDraft(claims=claims), self.evidence, {"flight"}))
        draft = FinalTravelDraft(claims=[flight, hotel])
        self.assertFalse(validate_claims(draft, self.evidence, {"flight", "hotel"}))
        self.assertTrue(validate_claims(draft, build_travel_evidence(self.state), {"flight", "hotel"}))
        with self.assertRaises(ValidationError):
            FinalTravelDraft(claims=[dict(flight, price=1)])

    def test_invalid_itinerary(self):
        intent = TravelIntent(**INTENT, total_budget=60, total_budget_scope="PER_PERSON")
        validation = validate_itinerary_requirements(TripItinerary(**PLAN), intent)
        self.assertFalse(validation.errors)
        self.assertEqual(validation.budget_assessment.total_budget, 120)
        for changes in [dict(duration_days=2), dict(days=PLAN["days"] * 2)]:
            with self.assertRaises(ValidationError):
                TripItinerary(**{**PLAN, **changes})
        for changes in [dict(destination="Paris"), dict(currency="USD"), dict(recommendations=["Confirmed reservation"]),
                        dict(recommendations=["https://example.org"])]:
            self.assertTrue(validate_itinerary_requirements(TripItinerary(**{**PLAN, **changes}), intent).errors)
        for cost in [0, 50, 121, -1, float("nan"), float("inf")]:
            with self.assertRaises(ValidationError):
                TripItinerary(**PLAN, estimated_total_cost=cost)

    def test_bounded_retries(self):
        with patch("agents.itinerary.structured_llm", ainvoke=AsyncMock(side_effect=[
            dict(PLAN, days=[]), dict(PLAN, destination="Paris"), PLAN
        ])) as model:
            result = asyncio.run(itinerary_agent(self.state))
        self.assertEqual(result["llm_calls"], 3)
        self.assertIsNotNone(result["itinerary"])
        self.assertNotIn("SECRET", str(model.ainvoke.call_args_list))
        with patch("agents.itinerary.structured_llm", ainvoke=AsyncMock(return_value=dict(PLAN, days=[]))):
            result = asyncio.run(itinerary_agent(self.state))
        self.assertIsNone(result["itinerary"])
        self.assertTrue(result["itinerary_validation_errors"])

    def test_bounded_preferences(self):
        for entries in [["x" * 101], [" "], ["x"] * 11]:
            with self.assertRaises(ValidationError):
                TravelIntent(interests=entries)


class EvidenceGraphTests(unittest.IsolatedAsyncioTestCase):
    async def test_new_turn_clears_evidence_and_keeps_preferences(self):
        self.enterContext(patch.dict(os.environ, LANGSMITH_TRACING="false", LANGCHAIN_TRACING_V2="false"))
        self.enterContext(patch("agents.travel_intent.extract_travel_intent", side_effect=[
            TravelIntent(**dict(INTENT, requested_services=["hotel"], return_date="2099-02-02")),
            TravelIntent(requested_services=["itinerary"], return_date="2099-02-01", dietary_preferences=[]),
        ]))
        self.enterContext(patch("graph.builder.hotel_agent", return_value={"hotel_results": HOTELS}))
        self.enterContext(patch("agents.final_agent.structured_llm", ainvoke=AsyncMock(return_value={"claims": []})))
        planner = self.enterContext(patch("agents.itinerary.structured_llm", ainvoke=AsyncMock(return_value=PLAN)))
        graph = build_travel_agent([], None, InMemorySaver())
        first = await run_travel_agent(graph, "HOTEL")
        self.assertIn("Hotel research", first["answer"])
        second = await run_travel_agent(graph, "SECRET_QUERY", thread_id=first["thread_id"])
        self.assertNotIn("Hotel research", second["answer"])
        self.assertEqual(second["travel_intent"]["dietary_preferences"], ["vegetarian"])
        self.assertEqual(second["itinerary"]["days"][0]["day"], 1)
        self.assertIn('"hotel_research_count": 0', planner.ainvoke.call_args.args[0][1].content)
