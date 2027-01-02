import unittest
from datetime import date
from unittest.mock import AsyncMock, patch

from agents.clarification import clarification_agent
from agents.final_agent import final_agent
from agents.travel_intent import travel_intent_agent
from constants.intent_policies import INTENT_EXTRACTION_POLICY
from models import TravelIntent
from models.agent_types import ClarificationAgentResult, FinalAgentResult, IntentAgentResult


class AgentContractTests(unittest.IsolatedAsyncioTestCase):
    async def test_prompt_and_merged_intent(self):
        model = AsyncMock(return_value=TravelIntent(adults=2))
        with patch("agents.travel_intent.structured_llm", ainvoke=model), patch(
            "agents.travel_intent.datetime"
        ) as clock:
            clock.now.return_value.date.return_value = date(2027, 1, 2)
            update = await travel_intent_agent({
                "request_id": "r1",
                "user_query": "Two adults",
                "travel_intent": {"destination": "Goa"},
            })

        system, user = model.await_args.args[0]
        self.assertEqual(system.content, INTENT_EXTRACTION_POLICY.format(current_date="2027-01-02"))
        self.assertIn("2027-01-02", system.content)
        self.assertEqual(user.content, "Two adults")
        result = IntentAgentResult.model_validate(update["intent_agent_result"])
        self.assertEqual(result.task_id, "r1.travel_intent")
        self.assertEqual(result.data.destination, "Goa")
        self.assertEqual(result.data.adults, 2)
        self.assertEqual(result.data.model_dump(mode="json"), update["travel_intent"])

    async def test_location_choices_and_clarification(self):
        pending = {
            "side": "destination",
            "candidates": [{"display_name": "Goa, India", "lat": 15, "lon": 74}],
        }
        state = {"request_id": "r2", "pending_location": pending}
        with patch("agents.travel_intent.extract_travel_intent") as extract:
            invalid = await travel_intent_agent(dict(state, user_query="9"))
            valid = await travel_intent_agent(dict(state, user_query="1"))
            extract.assert_not_awaited()

        for update in (invalid, valid):
            self.assertEqual(update["llm_calls"], 0)
            IntentAgentResult.model_validate(update["intent_agent_result"])
        self.assertEqual(invalid["pending_location"], pending)
        self.assertIsNone(valid["pending_location"])
        self.assertEqual(valid["travel_intent"]["destination"], "Goa")

        reply = clarification_agent({**state, **invalid})
        result = ClarificationAgentResult.model_validate(reply["clarification_agent_result"])
        self.assertEqual(result.task_id, "r2.clarification")
        self.assertEqual(result.data.message, reply["validated_answer"])
        self.assertIn("1. Goa, India", result.data.message)

    async def test_deterministic_answer_is_not_a_fallback(self):
        update = await final_agent({"request_id": "r3", "travel_intent": {"requested_services": ["hotel"]}})
        result = FinalAgentResult.model_validate(update["final_agent_result"])
        self.assertEqual(result.task_id, "r3.final_agent")
        self.assertEqual(result.data.validated_answer, update["validated_answer"])
        self.assertFalse(result.data.fallback_used)
        self.assertIsNone(result.data.draft)

    async def test_delhi_hotel_follow_up(self):
        from langgraph.checkpoint.memory import InMemorySaver
        from langsmith import tracing_context

        from graph import build_travel_agent
        from logic import run_travel_agent
        from models import HotelSearchResult, ProviderResult
        from services.agent_context import get_accepted_hotels
        from services.evidence_builder import current_evidence

        hotels = ProviderResult[HotelSearchResult](
            provider="tavily",
            status="SUCCESS",
            results=[HotelSearchResult(title="Delhi Hotel", url="https://example.org", description="Central")],
        )
        for live_prices in (False, True):
            with self.subTest(live_prices=live_prices), tracing_context(enabled=False), patch(
                "agents.travel_intent.extract_travel_intent",
                side_effect=[
                    TravelIntent(requested_services=["hotel"], adults=2, departure_date="2099-01-03",
                                 return_date="2099-01-05", requires_live_hotel_prices=live_prices),
                    TravelIntent(destination="Delhi", destination_country_code="IN"),
                ],
            ), patch("agents.hotel.tavily_search", return_value=hotels):
                graph = build_travel_agent([], None, InMemorySaver())
                first = await run_travel_agent(graph, "Hotels for two adults, January 3–5, 2099")
                self.assertIn("destination", first["missing_fields"])
                thread = first["thread_id"]
                reply = await run_travel_agent(graph, "Delhi, India", thread_id=thread)
                expected = "PARTIAL_SUCCESS" if live_prices else "SUCCESS"
                self.assertEqual(reply["service_status"]["hotel"], expected)
                snapshot = await graph.aget_state({"configurable": {"thread_id": thread}})
                state = snapshot.values
                self.assertEqual(get_accepted_hotels(state, current_evidence(state)), hotels.results)
