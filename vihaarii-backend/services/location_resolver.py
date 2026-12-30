from graph import TravelState
from logic import find_nearby_airports
from models import (
    FlightProviderResult, GeocodingAddress, GeocodingResult, LocationResolution, TravelIntent,
)
from utils import get_geolocation_for_provided_place


class LocationResolver:
    def __init__(self, airports, http_client):
        self.airports = airports
        self.http_client = http_client
        self.by_iata = {airport.iata_code.upper(): airport for airport in airports}

    def evaluate_candidates(
        self, place: str, candidates: list[GeocodingResult],
        country_code: str | None = None, region: str | None = None,
        incomplete: bool = False,
    ) -> LocationResolution:
        unique = {}
        for candidate in candidates:
            address = candidate.address or GeocodingAddress()
            if country_code and (address.country_code or "").upper() != country_code.upper():
                continue
            if region and region.strip().casefold() not in {
                (address.state or "").casefold(), (address.region or "").casefold()
            }:
                continue
            key = (candidate.display_name.casefold(), candidate.lat, candidate.lon)
            unique.setdefault(key, candidate)

        if not unique:
            return LocationResolution(status="NOT_FOUND")

        # Prominence can order choices but cannot establish the user's intent.
        choices = sorted(unique.values(), key=lambda c: c.importance or 0, reverse=True)
        first = choices[0]
        names = {first.display_name.casefold(), first.display_name.split(",")[0].strip().casefold()}
        if first.name:
            names.add(first.name.casefold())
        exact = place.strip().casefold() in names
        settlement = first.addresstype in (None, "city", "town", "village", "municipality")
        if len(choices) == 1 and exact and settlement and not incomplete:
            return LocationResolution(status="RESOLVED", location=first)
        return LocationResolution(status="AMBIGUOUS", candidates=choices)

    async def resolve_place(self, place, country_code=None, region=None):
        query = f"{place}, {region}" if region else place
        result = await get_geolocation_for_provided_place(self.http_client, query, country_code)
        if result.status == "FAILED":
            return LocationResolution(status="PROVIDER_FAILED", errors=result.errors)
        resolution = self.evaluate_candidates(
            place, result.results, country_code, region, result.status == "PARTIAL_SUCCESS"
        )
        if resolution.status == "NOT_FOUND" and result.errors:
            return LocationResolution(status="PROVIDER_FAILED", errors=result.errors)
        return resolution

    def nearby_codes(self, coordinates, limit):
        return [airport.iata_code for airport, _ in find_nearby_airports(
            coordinates, self.airports, limit=limit, max_radius=150
        )]

    async def resolve(self, state: TravelState) -> dict:
        intent = TravelIntent.model_validate(state["travel_intent"])
        pending = state.get("pending_location")
        if pending and pending["candidates"]:
            return {"clarification_required": True, "missing_fields": [f"ambiguous_{pending['side']}"]}
        confirmed = state.get("confirmed_locations") or {}
        codes = {}
        # Ask about one endpoint at a time so a numeric reply is unambiguous.
        for side in ("destination", "origin"):
            place = getattr(intent, side)
            country = getattr(intent, f"{side}_country_code")
            region = getattr(intent, f"{side}_region")
            code = (place or "").strip().upper()
            airport = self.by_iata.get(code)
            if airport:
                if country and airport.country_code.upper() != country:
                    return self.ask(side, "not_found")
                codes[side] = [code]
            elif side == "origin" and not place:
                codes[side] = self.nearby_codes((state["latitude"], state["longitude"]), 1)
            else:
                if side in confirmed:
                    location = GeocodingResult.model_validate(confirmed[side])
                else:
                    resolution = await self.resolve_place(place, country, region)
                    if resolution.status == "PROVIDER_FAILED":
                        failure = FlightProviderResult(
                            provider="nominatim", data_type="FLIGHT_STATUS", status="FAILED",
                            errors=resolution.errors,
                        )
                        return {"flight_results": failure.model_dump(mode="json"), "pending_location": None}
                    if resolution.status == "NOT_FOUND":
                        return self.ask(side, "not_found")
                    if resolution.status == "AMBIGUOUS":
                        return self.ask(side, "ambiguous", resolution.candidates)
                    location = resolution.location
                codes[side] = self.nearby_codes(
                    (location.lat, location.lon), 3 if side == "origin" else 1
                )
            if not codes[side]:
                return self.ask(side, "airport")

        return {
            "origin_iatas": codes["origin"], "destination_iata": codes["destination"][0],
            "missing_fields": [], "clarification_required": False, "pending_location": None,
        }

    @staticmethod
    def ask(side, reason, candidates=()):
        field = f"ambiguous_{side}" if reason == "ambiguous" else f"{side}_{reason}"
        return {
            "missing_fields": [field], "clarification_required": True,
            "pending_location": {
                "side": side, "candidates": [c.model_dump(mode="json") for c in candidates]
            },
        }
