from models.evidence import TravelEvidence
from models.final_response import FinalTravelDraft


def validate_claims(draft: FinalTravelDraft, evidence: TravelEvidence, services: set[str]) -> list[str]:
    allowed = {}
    if "flight" in services:
        allowed.update({f.source_id: f.evidence_type for f in evidence.flights})
    if "hotel" in services:
        allowed.update({h.source_id: h.evidence_type for h in evidence.hotel_research})
    seen = set()
    counts = {}
    for claim in draft.claims:
        if allowed.get(claim.source_id) != claim.claim_type or claim.source_id in seen:
            return ["Invalid, stale or duplicate source reference."]
        seen.add(claim.source_id)
        counts[claim.claim_type] = counts.get(claim.claim_type, 0) + 1
    if set(counts) != set(allowed.values()) or any(n > 3 for n in counts.values()):
        return ["Select one to three references for each available service."]
    return []
