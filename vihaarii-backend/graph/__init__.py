from .state import TravelState


def build_travel_agent(airports, http_client, checkpointer=None):
    # Agents and validators import TravelState while the builder imports them.
    from .builder import build_travel_agent as build

    return build(airports, http_client, checkpointer)
