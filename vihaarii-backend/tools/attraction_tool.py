"""Read destination-specific venue candidates once per planning turn."""
import logging
import os

import httpx
from pydantic import ValidationError

from models.attraction import Attraction
from services import schedule_evidence as catalog


def fetch_venues(destination: str) -> list[catalog.Venue]:
    url = os.getenv("TRIPBUDDY_ATTRACTIONS_URL")
    if not url:
        return []

    try:
        response = httpx.get(
            url,
            params={"destination": destination, "limit": 50},
            timeout=httpx.Timeout(8, connect=3),
        )
        response.raise_for_status()
        records = response.json()
    except (httpx.HTTPError, httpx.InvalidURL, ValueError):
        logging.getLogger(__name__).warning("Attraction lookup unavailable.")
        return []

    if not isinstance(records, list):
        return []

    venues = []
    for record in records[:50]:
        try:
            venue = catalog.Venue.model_validate(record)
        except ValidationError:
            continue
        if catalog.matches_destination(venue, destination):
            venues.append(venue)
    return venues


def research_attractions(intent, snapshot_id):
    venues = catalog.configured_venues()
    local = [
        (index, venue)
        for index, venue in enumerate(venues, 1)
        if catalog.matches_destination(venue, intent.destination)
    ]
    provider = "venue_catalog"
    if not local:
        provider = "attraction_feed"
        local = list(enumerate(fetch_venues(intent.destination), 1))

    interests = [term.casefold() for term in intent.interests]
    exclusions = {catalog.destination_key(term) for term in intent.places_to_avoid}

    def relevance(pair):
        venue = pair[1]
        text = f"{venue.location} {venue.category or ''}".casefold().replace("_", " ")
        return sum(term in text for term in interests)

    candidates = {}
    for index, venue in sorted(local, key=relevance, reverse=True):
        if catalog.destination_key(venue.location) in exclusions:
            continue

        source_id = f"{snapshot_id}:V{index}"
        candidate = Attraction(
            source_id=source_id,
            provider=provider,
            provider_place_id=venue.provider_place_id or str(index),
            name=venue.location,
            latitude=venue.lat,
            longitude=venue.lng,
            category=venue.category,
            minimum_visit_minutes=venue.minimum_visit_minutes,
            recommended_visit_minutes=venue.recommended_visit_minutes,
            minimum_verified=venue.minimum_verified,
        )
        candidates[source_id] = (candidate, venue)
        if len(candidates) == 20:
            break

    return candidates
