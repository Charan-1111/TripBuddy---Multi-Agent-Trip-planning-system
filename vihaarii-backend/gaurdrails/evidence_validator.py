from constants.search_limits import MAX_DISPLAY_FLIGHTS, MAX_DISPLAY_HOTELS
from models.evidence import TravelEvidence
from models.final_response import FinalTravelDraft
from models.travels import ValidationIssue


def selection_issues(
    draft: FinalTravelDraft, evidence: TravelEvidence, services: set[str]
) -> list[ValidationIssue]:
    allowed = {}
    if "flight" in services:
        allowed.update({f.source_id: f.evidence_type for f in evidence.flights})
    if "hotel" in services:
        allowed.update({h.source_id: h.evidence_type for h in evidence.hotel_research})

    seen = set()
    counts = {}
    issues = []
    for index, claim in enumerate(draft.claims):
        service = "flight" if claim.claim_type == "FLIGHT_STATUS" else "hotel"
        if service not in services:
            code, message = "UNREQUESTED_SERVICE", "Select only requested services."
        elif claim.source_id not in allowed:
            code, message = "UNKNOWN_EVIDENCE", "Use an ID from this request's evidence."
        elif allowed[claim.source_id] != claim.claim_type:
            code, message = "EVIDENCE_TYPE_MISMATCH", "Match the evidence type to its ID."
        elif claim.source_id in seen:
            code, message = "DUPLICATE_EVIDENCE", "Select each source only once."
        else:
            seen.add(claim.source_id)
            counts[claim.claim_type] = counts.get(claim.claim_type, 0) + 1
            continue
        issues.append(ValidationIssue(code=code, field=f"claims.{index}", message=message))

    exceeds_limit = (
        counts.get("FLIGHT_STATUS", 0) > MAX_DISPLAY_FLIGHTS
        or counts.get("HOTEL_RESEARCH", 0) > MAX_DISPLAY_HOTELS
    )
    if not issues and (set(counts) != set(allowed.values()) or exceeds_limit):
        issues.append(ValidationIssue(
            code="SELECTION_COUNT",
            field="claims",
            message=(
                f"Select 1 to {MAX_DISPLAY_FLIGHTS} flight references and "
                f"1 to {MAX_DISPLAY_HOTELS} hotel references when available."
            ),
        ))
    return issues


def validate_claims(draft: FinalTravelDraft, evidence: TravelEvidence, services: set[str]) -> list[str]:
    return [issue.message for issue in selection_issues(draft, evidence, services)]
