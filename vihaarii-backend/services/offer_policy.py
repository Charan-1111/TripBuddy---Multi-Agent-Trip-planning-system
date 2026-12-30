"""Only adapters registered here may contribute prices to a public plan."""

import hashlib
import json
from datetime import datetime, timedelta, timezone

from models.expense import ProviderPrice

# (adapter, service) -> maximum accepted quote age. No live adapters yet.
TRUSTED_OFFERS: dict[tuple[str, str], timedelta] = {}


def fingerprint(intent: dict) -> str:
    encoded = json.dumps(intent, sort_keys=True, default=str).encode()
    return hashlib.sha256(encoded).hexdigest()


def current_offer(price: ProviderPrice, intent: dict, now: datetime | None = None) -> bool:
    age = TRUSTED_OFFERS.get((price.provider, price.category))
    if not age or price.category not in (intent.get("requested_services") or []):
        return False
    if price.request_fingerprint != fingerprint(intent):
        return False
    if price.currency != (intent.get("currency") or "INR"):
        return False
    start, end = price.retrieved_at, price.expires_at
    if not start or not end or not start.tzinfo or not end.tzinfo:
        return False
    now = now or datetime.now(timezone.utc)
    return start <= now < end and now - start < age
