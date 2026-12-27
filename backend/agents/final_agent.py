import json

from langchain_core.messages import AIMessage, HumanMessage, SystemMessage

from constants.agent_policies import COMMON_TRAVEL_POLICY
from constants.final_respons_policies import FINAL_RESPONSE_POLICY
from graph import TravelState
from llm.groq import llm
from models.final_response import FinalTravelDraft
from services.evidence_builder import current_evidence
from services.response_renderer import render_response

structured_llm = llm.with_structured_output(FinalTravelDraft, method="json_schema")


def final_agent(state: TravelState):
    evidence = current_evidence(state)
    services = set(state["travel_intent"].get("requested_services") or [])
    calls = state.get("llm_calls", 0)
    draft = None
    errors = []
    # Hotel references have no ranking features. Preserve provider order for hotel-only searches.
    if "flight" in services and len(evidence.flights) > 3:
        calls += 1
        payload = {"requested_services": sorted(services), "evidence": evidence.model_dump(mode="json", exclude={"selected_prices"})}
        try:
            output = structured_llm.invoke([
                SystemMessage(content=COMMON_TRAVEL_POLICY + FINAL_RESPONSE_POLICY),
                HumanMessage(content=json.dumps(payload)),
            ])
            draft = FinalTravelDraft.model_validate(output)
        except Exception:
            errors = ["Could not select sources. Used the first validated records."]

    answer, issues = render_response(evidence, services, draft, state.get("itinerary"))
    for issue in state.get("itinerary_validation_errors", []):
        if issue["code"] == "OVER_BUDGET":
            answer += "\n\nLast proposed plan: " + issue["message"]
            break

    return {
        "messages": [AIMessage(content=answer)],
        "response_validation_errors": errors + issues,
        "llm_calls": calls,
    }
