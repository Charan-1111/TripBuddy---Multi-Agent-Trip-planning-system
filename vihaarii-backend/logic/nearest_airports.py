from models import Airport
from utils import calculate_distance

def find_nearby_airports(
    user_current_location: tuple,
    airports: list[Airport],
    limit: int = 1,
    max_radius: float | None = None,
):
    candidates = [
        (
            airport,
            calculate_distance(user_current_location, (airport.latitude, airport.longitude))
        )
        for airport in airports
        # if airport.scheduled_service and airport.iata_code # we are filtering right
    ]

    if max_radius is not None:
        candidates = [
            candidate for candidate in candidates if candidate[1] <= max_radius
        ]

    candidates = sorted(candidates, key= lambda candidate: candidate[1])[:limit]

    return candidates
