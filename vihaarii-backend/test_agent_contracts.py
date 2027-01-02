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
