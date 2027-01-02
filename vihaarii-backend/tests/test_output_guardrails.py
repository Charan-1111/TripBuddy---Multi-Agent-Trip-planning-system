import asyncio
import json
import os
import time
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, patch

import httpx
from fastapi import FastAPI
from langchain_core.exceptions import OutputParserException
from langgraph.checkpoint.memory import InMemorySaver
from pydantic import ValidationError

from agents.final_agent import final_agent
from agents.itinerary import itinerary_agent, structured_llm
from graph import build_travel_agent
from handlers.travel_agent import travel_agent
from logic import run_travel_agent
from models import AirportData, TravelIntent, TravelResponse
from models.expense import ProviderPrice
from services.evidence_builder import current_evidence, normalize_searches
from services.offer_policy import TRUSTED_OFFERS, current_offer, fingerprint
from tests.test_evidence import FLIGHTS, HOTELS, INTENT, PLAN


class RetryTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.model = self.enterContext(patch("agents.itinerary.structured_llm", ainvoke=AsyncMock()))
        self.state = {"travel_intent": INTENT}

    async def test_langchain_wrapped_overlap_has_specific_safe_feedback(self):
        activity = PLAN["days"][0]["activities"][0]
        day = dict(PLAN["days"][0], activities=[
            dict(activity, time="09:00", duration_minutes=180, name="PRIVATE_DRAFT"),
            dict(activity, time="10:00"),
        ])
        with self.assertRaises(OutputParserException) as caught:
            structured_llm.last.parse(json.dumps(dict(PLAN, days=[day])))
        self.model.ainvoke.side_effect = [caught.exception, PLAN]
        result = await itinerary_agent(self.state)
        repair = json.loads(self.model.ainvoke.call_args.args[0][1].content)
        issue = repair["validation_errors"][0]
        self.assertEqual(issue["code"], "ACTIVITY_OVERLAP")
        self.assertEqual(issue["field"], "days.0.activities.1")
        self.assertNotIn("PRIVATE_DRAFT", str(repair) + str(result))
        self.assertEqual(result["itinerary_attempts"], 2)
        self.assertIsNotNone(result["itinerary"])

    async def test_malformed_json_is_distinct_from_schema_failure(self):
        with self.assertRaises(OutputParserException) as caught:
            structured_llm.last.parse("PRIVATE_INVALID_JSON")
        self.model.ainvoke.side_effect = caught.exception
        result = await itinerary_agent(self.state)
        self.assertEqual(result["itinerary_validation_errors"][0]["code"], "INVALID_JSON")
        self.assertNotIn("PRIVATE_INVALID_JSON", str(result))
        self.assertIsNone(result["itinerary"])

    async def test_semantic_repair_and_timeout(self):
        rejected = dict(PLAN, destination="Wrong")
        self.model.ainvoke.side_effect = [rejected, TimeoutError(), PLAN]
        with patch("services.generation.asyncio.sleep") as sleep:
            result = await itinerary_agent(self.state)
        sleep.assert_awaited_once()
        self.assertEqual(result["itinerary_attempts"], 3)
        self.assertEqual(result["llm_calls"], 3)
        self.assertNotIn("Wrong", str(result))
        for call in self.model.ainvoke.call_args_list[1:]:
            system, data = call.args[0]
            self.assertNotIn("Wrong", system.content)
            repair = json.loads(data.content)
            self.assertEqual(repair["rejected_candidate"]["destination"], "Wrong")
            self.assertEqual(repair["validation_errors"][0]["code"], "DESTINATION")

    async def test_no_time_or_retry_after_exceeds_deadline(self):
        result = await itinerary_agent(dict(self.state, request_deadline=time.monotonic() - 1))
        self.assertEqual(result["itinerary_attempts"], 0)
        self.model.ainvoke.assert_not_awaited()
        self.model.ainvoke.side_effect = httpx.HTTPStatusError(
            "private", request=httpx.Request("POST", "https://example.org"),
            response=httpx.Response(429, headers={"retry-after": "120"}),
        )
        result = await itinerary_agent(self.state)
        self.assertEqual(result["itinerary_attempts"], 1)
        self.assertNotIn("private", str(result))

    async def test_cancellation_and_programming_error(self):
        self.model.ainvoke.side_effect = asyncio.CancelledError()
        with self.assertRaises(asyncio.CancelledError):
            await itinerary_agent(self.state)
        self.model.ainvoke.side_effect = RuntimeError("private")
        result = await itinerary_agent(self.state)
        self.assertEqual(result["itinerary_attempts"], 1)
        self.assertFalse(result["itinerary_validation_errors"][0]["repairable"])
        self.assertNotIn("private", str(result))

    async def test_stalled_model_is_cancelled_at_stage_deadline(self):
        waiting = asyncio.Event()
        cancelled = asyncio.Event()

        async def stall(messages):
            try:
                await waiting.wait()
            finally:
                cancelled.set()

        self.model.ainvoke.side_effect = stall
        with patch("agents.itinerary.ITINERARY_SECONDS", 0.1):
            result = await asyncio.wait_for(itinerary_agent(self.state), 1)
        self.assertTrue(cancelled.is_set())
        self.assertEqual(result["itinerary_attempts"], 1)
        self.assertEqual(result["itinerary_validation_errors"][0]["code"], "DEADLINE_EXCEEDED")

    async def test_selection_repair(self):
        state = dict(travel_intent=dict(INTENT, requested_services=["flight"]), flight_results=FLIGHTS)
        state.update(normalize_searches(state))
        ref = state["travel_evidence"]["flights"][3]["source_id"]
        model = AsyncMock(side_effect=[
            {"claims": [{"claim_type": "FLIGHT_STATUS", "source_id": "old"}]},
            {"claims": [{"claim_type": "FLIGHT_STATUS", "source_id": ref}]},
        ])
        with patch("agents.final_agent.structured_llm", ainvoke=model):
            result = await final_agent(state)
        self.assertEqual(result["output_attempts"], 2)
        self.assertIn("UNKNOWN_EVIDENCE", model.call_args.args[0][1].content)
        self.assertIn("AB103", result["validated_answer"])
        self.assertNotIn("AB100", result["validated_answer"])
        self.assertFalse(result["response_validation_errors"])

    def test_stale_snapshot_and_empty_results(self):
        state = dict(travel_intent=dict(INTENT, requested_services=["flight"]), flight_results=FLIGHTS)
        state.update(normalize_searches(state))
        state["travel_intent"]["adults"] = 5
        self.assertFalse(current_evidence(state).flights)
        state["flight_results"] = dict(FLIGHTS, results=[])
        self.assertEqual(normalize_searches(state)["flight_results"]["status"], "NO_RESULTS")

    def test_quote_binding_and_age(self):
        now = datetime(2030, 1, 1, tzinfo=timezone.utc)
        intent = dict(INTENT, requested_services=["flight"])
        price = ProviderPrice(
            provider="fixture", category="flight", source_id="trip:P1",
            currency="INR", amount=500, pricing_basis="ONE_TIME", cost_scope="PER_GROUP",
            request_fingerprint=fingerprint(intent), retrieved_at=now,
            expires_at=now + timedelta(minutes=10),
        )
        self.assertFalse(current_offer(price, intent, now))
        with patch.dict(TRUSTED_OFFERS, {("fixture", "flight"): timedelta(minutes=5)}):
            self.assertTrue(current_offer(price, intent, now))
            self.assertFalse(current_offer(price, dict(intent, adults=4), now))
            self.assertFalse(current_offer(price, intent, now + timedelta(minutes=5)))
            self.assertFalse(current_offer(price, intent, now - timedelta(seconds=1)))
            expired = price.model_copy(update={"expires_at": now})
            self.assertFalse(current_offer(expired, intent, now))


class OutputGraphTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.enterContext(patch.dict(os.environ, LANGSMITH_TRACING="false", LANGCHAIN_TRACING_V2="false"))
        self.extract = self.enterContext(patch("agents.travel_intent.extract_travel_intent"))
        self.flight = self.enterContext(patch(
            "graph.builder.FlightAgent.flight_agent", new=AsyncMock(return_value={"flight_results": FLIGHTS})
        ))
        self.hotel = self.enterContext(patch("graph.builder.hotel_agent", return_value={"hotel_results": HOTELS}))
        self.planner = self.enterContext(patch("agents.itinerary.structured_llm", ainvoke=AsyncMock()))
        self.selector = self.enterContext(patch("agents.final_agent.structured_llm", ainvoke=AsyncMock()))
        self.graph = build_travel_agent([
            AirportData("HYD", "Hyderabad", "Hyderabad", "IN", 17, 78, "large_airport"),
            AirportData("GOI", "Goa", "Goa", "IN", 15, 74, "large_airport"),
        ], None, InMemorySaver())

    async def test_provider_rejection_is_not_a_validation_failure(self):
        self.extract.return_value = TravelIntent(**INTENT)
        self.planner.ainvoke.side_effect = httpx.HTTPStatusError(
            "PRIVATE_RESPONSE", request=httpx.Request("POST", "https://example.org"),
            response=httpx.Response(400),
        )
        with self.assertLogs("services.generation", level="WARNING") as logs:
            result = await run_travel_agent(self.graph, "plan")
        self.assertIn("http_status=400", str(logs.output))
        self.assertNotIn("PRIVATE_RESPONSE", str(logs.output) + str(result))
        self.assertEqual(result["service_status"]["itinerary"], "FAILED")
        self.assertEqual(result["itinerary_attempts"], 1)
        self.assertIn("provider", result["answer"])

    async def test_oversize_request_retries_with_smaller_payload(self):
        self.extract.return_value = TravelIntent(**INTENT)
        self.planner.ainvoke.side_effect = [
            httpx.HTTPStatusError("large", request=httpx.Request("POST", "https://example.org"),
                                  response=httpx.Response(413)),
            PLAN,
        ]
        result = await run_travel_agent(self.graph, "plan")
        self.assertEqual(result["planning_status"], "COMPLETE")
        first, second = [call.args[0][1].content for call in self.planner.ainvoke.call_args_list]
        self.assertLess(len(second), len(first))
        self.assertEqual(json.loads(first)["travel_requirements"], json.loads(second)["travel_requirements"])

    async def test_itinerary_transport_recovery_then_semantic_repair(self):
        self.extract.return_value = TravelIntent(**INTENT)
        self.planner.ainvoke.side_effect = [
            TimeoutError("private"), dict(PLAN, destination="Wrong"), PLAN,
        ]
        with patch("services.generation.retry_delay", return_value=0.001), \
                self.assertLogs("tripbuddy.planning", level="INFO") as logs:
            result = await run_travel_agent(self.graph, "plan")
        self.assertEqual(result["planning_status"], "COMPLETE")
        self.assertEqual(result["itinerary_attempts"], 3)
        self.assertEqual(result["llm_calls"], 4)
        trace = "\n".join(logs.output)
        for attempt, status in enumerate(["FAILED", "FAILED", "SUCCESS"], 1):
            self.assertEqual(trace.count(f"stage=itinerary_agent attempt={attempt} status={status}"), 1)
        self.assertNotIn("private", trace)
        self.assertNotIn("Wrong", trace)
        self.extract.assert_awaited_once()

    async def test_itinerary_transport_exhaustion(self):
        self.extract.return_value = TravelIntent(**INTENT)
        self.planner.ainvoke.side_effect = TimeoutError()
        with patch("services.generation.retry_delay", return_value=0.001):
            result = await run_travel_agent(self.graph, "plan")
        self.assertEqual(self.planner.ainvoke.await_count, 3)
        self.assertEqual(result["itinerary_attempts"], 3)
        self.assertIsNone(result["itinerary"])

    async def test_exhaustion_preserves_searches_then_resets(self):
        self.extract.side_effect = [
            TravelIntent(**dict(INTENT, origin="HYD", destination="GOI", return_date="2099-02-02",
                                requested_services=["flight", "hotel", "itinerary"])),
            TravelIntent(requested_services=["itinerary"], destination="Goa", return_date="2099-02-01"),
        ]
        self.planner.ainvoke.return_value = dict(PLAN, destination="REJECTED")
        self.selector.ainvoke.return_value = {"claims": [{"url": "https://fake.example"}]}
        first = await run_travel_agent(self.graph, "plan")
        self.assertEqual(first["planning_status"], "PARTIAL")
        self.assertIsNone(first["itinerary"])
        self.assertEqual(first["service_status"]["itinerary"], "VALIDATION_FAILED")
        self.assertEqual(first["llm_calls"], 6)
        self.assertEqual(first["output_attempts"], 2)
        self.assertIn("OUTPUT_FALLBACK", [w["code"] for w in first["warnings"]])
        self.assertIn("AB100", first["answer"])
        self.assertNotIn("SECRET", first["answer"])
        self.assertNotIn("REJECTED", str(first))
        self.assertNotIn("fake.example", str(first))
        self.flight.assert_awaited_once()
        self.hotel.assert_called_once()
        self.planner.ainvoke.return_value = PLAN
        second = await run_travel_agent(self.graph, "again", thread_id=first["thread_id"])
        self.assertEqual(second["planning_status"], "COMPLETE")
        self.assertEqual(second["itinerary_attempts"], 1)
        self.assertEqual(second["output_attempts"], 0)
        self.assertIsNone(second["flight_results"])
        self.assertFalse(second["itinerary_validation_errors"])
        with self.assertRaises(ValidationError):
            TravelResponse.model_validate(dict(second, flight_results=FLIGHTS))
        with self.assertRaises(ValidationError):
            TravelResponse.model_validate(dict(second, planning_status="FAILED"))

    async def test_complete_api_and_incomplete_prices(self):
        self.extract.return_value = TravelIntent(**dict(
            INTENT, origin="HYD", destination="GOI", return_date="2099-02-02",
            requested_services=["flight", "hotel", "itinerary"],
            currency="INR", total_budget=1000, total_budget_scope="PER_GROUP",
        ))
        self.flight.return_value = {
            "flight_results": dict(FLIGHTS, results=FLIGHTS["results"][:1])
        }
        self.hotel.return_value = {"hotel_results": dict(HOTELS, status="SUCCESS", errors=[])}
        day = PLAN["days"][0]
        self.planner.ainvoke.return_value = dict(
            PLAN, destination="GOI", days=[day, dict(day, day=2)], duration_days=2,
        )
        app = FastAPI()
        app.include_router(travel_agent)
        app.state.travel_graph = self.graph
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            response = await client.post("/api/travel", json={"message": "plan"})
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["planning_status"], "COMPLETE")
        self.assertEqual(data["flight_results"]["availability"], "UNKNOWN")
        self.assertIsNone(data["hotel_results"]["price"])
        self.assertEqual(data["budget"]["unknown_categories"], ["flight", "hotel"])
        self.assertEqual(data["budget"]["status"], "PARTIALLY_VERIFIED")
        self.assertIsNone(data["budget"]["remaining_allocation"])
        self.assertIsNone(data["itinerary"]["estimated_total_cost"])
        self.assertNotIn("SECRET", data["answer"])
        with self.assertRaises(ValidationError):
            TravelResponse.model_validate(dict(data, budget=dict(data["budget"], known_subtotal=1)))
        with self.assertRaises(ValidationError):
            TravelResponse.model_validate(dict(data, hotel_results=dict(data["hotel_results"], price=1)))

    async def test_parallel_principals_and_clarification(self):
        async def extract(user_message, current_date):
            if user_message == "missing":
                return TravelIntent(requested_services=["itinerary"])
            return TravelIntent(**dict(INTENT, origin="HYD", destination="GOI",
                                       requested_services=["flight"], requires_live_fares=True))

        self.extract.side_effect = extract
        self.selector.ainvoke.return_value = {"claims": []}
        flight, clarification = await asyncio.gather(
            run_travel_agent(self.graph, "flight", thread_id="same", principal="one"),
            run_travel_agent(self.graph, "missing", thread_id="same", principal="two"),
        )
        self.assertEqual(flight["planning_status"], "PARTIAL")
        self.assertFalse(flight["flight_results"]["capabilities"]["live_fares"])
        self.assertEqual(clarification["planning_status"], "CLARIFICATION_REQUIRED")
        self.assertIsNone(clarification["flight_results"])
        self.assertEqual(clarification["service_status"], {})
        self.assertEqual(clarification["output_attempts"], 0)
