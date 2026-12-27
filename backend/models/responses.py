from pydantic import BaseModel, Field
from .travels import PublishedItinerary, ValidationIssue
from .travel_intent import TravelIntent
from .provider import ProviderResult, ProviderError
from .flight import FlighStatus, FlightProviderResult
from .hotel import HotelSearchResult

class TravelResponse(BaseModel):
    success : bool = True
    thread_id : str
    answer : str

    travel_intent: TravelIntent | None = None
    clarification_required: bool = False

    missing_fields: list[str] = Field(
        default_factory= list
    )
    

    flight_results : FlightProviderResult | None
    hotel_results : ProviderResult[HotelSearchResult] | None
    itinerary : PublishedItinerary | None = None
    itinerary_validation_errors: list[ValidationIssue] = Field(default_factory=list)

    llm_calls : int = Field(default=0, ge=0)


class ErrorResponse(BaseModel):
    success : bool = False
    error : str