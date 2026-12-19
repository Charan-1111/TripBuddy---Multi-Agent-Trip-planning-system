from graph import TravelState
from models import TravelIntent
from logic import find_nearby_airports
from utils import get_geolocation_for_provided_place


class LocationResolver:
    def __init__(self, airports, http_client):
        self.airports= airports
        self.http_client= http_client

        self.by_iata = {
            airport.iata_code.upper(): airport
            for airport in airports
            if airport.iata_code
        }


    async def resolve_place(self, place: str, limit : int = 3) -> list[str]:
        code = place.strip().upper()

        if code in self.by_iata:
            return [code]

        coordinates = (
            await get_geolocation_for_provided_place(
                self.http_client,
                place
            )
        )

        if coordinates is None:
            return []

        nearby = find_nearby_airports(
            coordinates,
            self.airports,
            limit= limit,
            max_radius= 150
        )

        return [
            airport.iata_code
            for airport, _ in nearby
        ]

    async def resolve(self, state : TravelState) -> dict:
        intent = TravelIntent.model_validate(
            state["travel_intent"]
        )

        origin_iatas = []
        destination_iatas = []

        if intent.origin:
            origin_iatas = await self.resolve_place(intent.origin)
        elif state.get("latitude") is not None and state.get("longitude") is not None:
            nearby = find_nearby_airports(
                (
                    state["latitude"],
                    state["longitude"]
                ),
                self.airports,
                limit= 3,
                max_radius= 150
            )

            origin_iatas = [
                airport.iata_code
                for airport, _ in nearby
            ]

        if intent.destination:
            destination_iatas = await self.resolve_place(intent.destination, limit=1)

        missing_fields = []

        if not origin_iatas:
            missing_fields.append("origin_airport")

        if not destination_iatas:
            missing_fields.append("destination_airport")

        return {
            "origin_iatas" : origin_iatas,
            "destination_iatas" : (
                destination_iatas[0]
                if destination_iatas
                else None
            ),
            "missing_fields" : missing_fields,
            "clarification_required" : bool(
                missing_fields
            )
        }