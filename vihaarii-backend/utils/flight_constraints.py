def get_flight_constraints(flight_results: dict | None) -> list[str]:
    if not flight_results:
        return ["No flight information is available."]

    capabilities = flight_results.get("capabilities") or {}
    constraints = []

    if capabilities.get("live_fares") is not True:
        constraints.append("Do not present flight prices as verified fares.")

    if capabilities.get("bookable_inventory") is not True:
        constraints.append("Do not claim seat or ticket availability.")

    if capabilities.get("requested_date_verified") is not True:
        constraints.append("Do not claim flights operate on the requested dates.")

    return constraints
