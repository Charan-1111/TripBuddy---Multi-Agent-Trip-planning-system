# Defines which data model belongs to which agents
from .agent_result import AgentResult
from .provider import ProviderResult
from .hotel import HotelSearchResult
from .flight import FlightProviderResult
from .travels import PublishedItinerary
from .travel_intent import TravelIntent
from .agent_payloads import (
    FinalAgentData,
    ClarificationData
)


HotelAgentResult = AgentResult[
    ProviderResult[HotelSearchResult]
]

FlightAgentResult = AgentResult[
    FlightProviderResult
]

ItineraryAgentResult = AgentResult[
    PublishedItinerary
]

IntentAgentResult = AgentResult[
    TravelIntent
]


FinalAgentResult = AgentResult[
    FinalAgentData
]

ClarificationAgentResult = AgentResult[
    ClarificationData
]