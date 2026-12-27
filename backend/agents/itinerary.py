import json

from langchain_core.messages import HumanMessage, SystemMessage

from constants.agent_policies import COMMON_TRAVEL_POLICY
from constants.itinerary_policies import ITINERARY_POLICY
from graph import TravelState
from gaurdrails.itinerary_validator import validate_itinerary
from llm.groq import llm
from models import TravelIntent, TripItinerary
from services.evidence_builder import current_evidence
from utils.flight_constraints import get_flight_constraints

structured_llm = llm.with_structured_output(TripItinerary, method="json_schema")


def itinerary_agent(state: TravelState):
    intent = TravelIntent.model_validate(state["travel_intent"])
    evidence = current_evidence(state)
    summary = evidence.planning_summary()
    constraints = get_flight_constraints({"capabilities": summary["flight_capabilities"]})
    requirements = intent.model_dump(mode="json", exclude_none=True, include={
        "destination", "destination_region", "destination_country_code", "departure_date",
        "return_date", "adults", "children", "infants", "travel_style", "interests",
        "dietary_preferences", "accessibility_requirements", "places_to_avoid", "travel_pace",
        "total_budget", "total_budget_scope", "hotel_budget", "hotel_budget_scope",
        "flight_budget", "flight_budget_scope", "requested_services",
    })
    payload = {
        "travel_requirements": requirements,
        "planning_evidence": summary,
        "currency": intent.currency or "INR",
    }
    data = HumanMessage(content=json.dumps(payload, ensure_ascii=False))
    errors = []
    for attempt in range(1, 4):
        policy = "\n".join([COMMON_TRAVEL_POLICY, ITINERARY_POLICY, *constraints, *errors])
        try:
            draft = structured_llm.invoke([SystemMessage(content=policy), data])
            plan = TripItinerary.model_validate(draft)
        except Exception:
            errors = ["Return a valid structured itinerary."]
            continue
        errors = validate_itinerary(plan, intent)
        if not errors:
            break

    return {
        "itinerary": None if errors else plan.model_dump(mode="json"),
        "itinerary_validation_errors": errors,
        "llm_calls": state.get("llm_calls", 0) + attempt,
    }
