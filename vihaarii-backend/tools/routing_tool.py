"""Fetch directed OSRM table estimates for matched coordinates only."""
import math
import os
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

import httpx

from models.route import RouteEstimate, TravelMode


def _measurement(value):
    return (
        type(value) in (int, float)
        and 0 <= value <= 100_000_000
        and math.isfinite(value)
    )


def fetch_matrix(
    url: str,
    points: dict[str, tuple[float, float]],
    mode: TravelMode,
    snapshot: str,
) -> dict[tuple[str, str], RouteEstimate]:
    coordinates = ";".join(f"{lng},{lat}" for lat, lng in points.values())
    try:
        response = httpx.get(
            f"{url.rstrip('/')}/{coordinates}",
            params={"annotations": "duration,distance"},
            timeout=httpx.Timeout(5, connect=2),
        )
        response.raise_for_status()
        payload = response.json()
    except (httpx.HTTPError, httpx.InvalidURL, ValueError):
        return {}

    if not isinstance(payload, dict) or payload.get("code") != "Ok":
        return {}

    durations = payload.get("durations")
    distances = payload.get("distances")
    size = len(points)
    for matrix in (durations, distances):
        if not isinstance(matrix, list) or len(matrix) != size:
            return {}
        if any(not isinstance(row, list) or len(row) != size for row in matrix):
            return {}

    routes = {}
    now = datetime.now(timezone.utc)
    for i, origin in enumerate(points):
        for j, destination in enumerate(points):
            seconds, meters = durations[i][j], distances[i][j]
            if i == j or not _measurement(seconds) or not _measurement(meters):
                continue

            routes[origin, destination] = RouteEstimate(
                source_id=f"{snapshot}:R{origin.split(':')[-1]}-{destination.split(':')[-1]}",
                provider="osrm",
                origin_place_id=origin,
                destination_place_id=destination,
                travel_mode=mode,
                duration_seconds=math.ceil(seconds),
                distance_meters=math.ceil(meters),
                retrieved_at=now,
            )
    return routes


class RouteCache:
    """A single itinerary invocation owns this cache, including any repair attempts."""

    def __init__(self, mode: TravelMode, snapshot: str):
        self.mode = mode
        self.snapshot = snapshot
        self.url = os.getenv(f"TRIPBUDDY_{mode}_TABLE_URL")
        self.routes = {}
        self.attempted = set()

    def shorter_order(self, records):
        """Suggest a shorter order for flexible visits, keeping the endpoints fixed."""
        ids = [record.get("attraction_id") for record in records]
        if len(ids) < 4 or not all(ids) or len(set(ids)) != len(ids):
            return None

        def travel_time(order):
            legs = [self.routes.get(pair) for pair in zip(order, order[1:])]
            if any(leg is None for leg in legs):
                return math.inf
            return sum(leg.duration_seconds for leg in legs)

        best = ids
        best_time = travel_time(ids)
        for i in range(1, len(ids) - 2):
            for j in range(i + 1, len(ids) - 1):
                candidate = ids.copy()
                candidate[i], candidate[j] = candidate[j], candidate[i]
                duration = travel_time(candidate)
                if duration < best_time:
                    best, best_time = candidate, duration

        return [ids.index(key) + 1 for key in best] if best != ids else None

    def populate(self, days):
        if not self.url:
            return

        batches = []
        batch = {}
        for day in days:
            activities = day["activities"]
            for first, second in zip(activities, activities[1:]):
                origin = first.get("attraction_id")
                target = second.get("attraction_id")
                if not origin or not target or origin == target:
                    continue
                if (origin, target) in self.attempted:
                    continue

                if len(batch.keys() | {origin, target}) > 24:
                    batches.append(batch)
                    batch = {}
                batch[origin] = first["lat"], first["lng"]
                batch[target] = second["lat"], second["lng"]
                self.attempted.add((origin, target))

        if batch:
            batches.append(batch)
        if not batches:
            return

        # Regular plans need one table. Limit in-flight calls for larger catalogs.
        with ThreadPoolExecutor(max_workers=3) as pool:
            requests = [
                pool.submit(fetch_matrix, self.url, points, self.mode, self.snapshot)
                for points in batches
            ]
            for points, request in zip(batches, requests, strict=True):
                self.attempted.update((a, b) for a in points for b in points)
                self.routes.update(request.result())
