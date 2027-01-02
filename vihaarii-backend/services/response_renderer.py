from constants.search_limits import MAX_DISPLAY_FLIGHTS, MAX_DISPLAY_HOTELS
from gaurdrails.generation_errors import itinerary_failure_message
from gaurdrails.evidence_validator import validate_claims
from models.evidence import TravelEvidence
from models.final_response import FinalTravelDraft


def render_response(evidence: TravelEvidence, services: set[str], draft: FinalTravelDraft | None,
                    itinerary: dict | None, itinerary_errors: list[dict] | None = None) -> tuple[str, list[str]]:
    errors = validate_claims(draft, evidence, services) if draft else []
    selected = {c.source_id for c in draft.claims} if draft and not errors else set()
    sections = []
    if "flight" in services:
        if evidence.geocoding_failed:
            sections.append("I couldn't verify the location. Please retry or provide airport codes.")
        elif evidence.flight_status == "NO_RESULTS":
            sections.append("No matching flight status records were returned.")
        elif not evidence.flights:
            sections.append("I couldn't retrieve flight status information.")
        else:
            records = [f for f in evidence.flights if not selected or f.source_id in selected]
            lines = ["**Flight status**"]
            if evidence.flight_status == "PARTIAL_SUCCESS":
                lines.append("Some flight records could not be retrieved or validated.")
            for flight in records[:MAX_DISPLAY_FLIGHTS]:
                lines.append(f"- {flight.flight_number} ({flight.origin_iata} → "
                             f"{flight.destination_iata}) was reported as {flight.operational_status}.")
            lines.append("Schedules for your dates, fares and seat availability are unverified.")
            sections.append("\n".join(lines))

    if "hotel" in services:
        if evidence.hotel_status == "NO_RESULTS":
            sections.append("No matching hotel research sources were returned.")
        elif not evidence.hotel_research:
            sections.append("I couldn't retrieve hotel research.")
        else:
            indices = [
                str(i)
                for i, hotel in enumerate(evidence.hotel_research, 1)
                if not selected or hotel.source_id in selected
            ][:MAX_DISPLAY_HOTELS]
            prefix = "Some sources could not be retrieved. " if evidence.hotel_status == "PARTIAL_SUCCESS" else ""
            sections.append(f"**Hotel research**\n{prefix}See search results {', '.join(indices)}. "
                            "Confirm rates and room availability with the property.")

    if "itinerary" in services:
        if itinerary:
            days = itinerary["duration_days"]
            unit = "day" if days == 1 else "days"
            sections.append(f"Your suggested itinerary covers {days} {unit}. "
                            "Costs are estimates and may exclude travel and accommodation.")
            assessment = itinerary.get("feasibility", {})
            if assessment.get("routes_checked"):
                sections.append("Route times are estimates. Allow for delays and traffic.")
            if assessment.get("status") in ("UNVERIFIED", "PARTIALLY_VERIFIED"):
                sections.append("Some schedule details are unverified. Check the itinerary warnings.")
            budget = itinerary.get("budget_assessment")
            if budget:
                currency = budget["currency"]
                if budget["category_costs"]:
                    sections.append(
                        f"Known group costs: {currency} {budget['known_cost']} "
                        f"({budget['verified_cost']} verified, {budget['estimated_cost']} estimated)."
                    )
                if budget["missing_categories"]:
                    missing = ", ".join(
                        item.replace("_", " ") for item in budget["missing_categories"]
                    )
                    sections.append(f"Incomplete costs: {missing}. The full trip cost is unknown.")
                elif budget["remaining_budget"] is not None:
                    sections.append(
                        f"Remaining group budget for listed costs: "
                        f"{currency} {budget['remaining_budget']}."
                    )
        else:
            sections.append(
                itinerary_failure_message(itinerary_errors or [])
                or "I couldn't validate the itinerary. Please try again."
            )
    return "\n\n".join(sections) or "Which travel services would you like?", errors
