from dataclasses import dataclass

@dataclass(frozen= True)
class Airport:
    name: str
    iata_code: str | None
    latitude: float
    longitude: float
    scheduled_service: bool

@dataclass(frozen= True)
class AirportData:
    iata_code: str
    name: str
    city: str
    country_code: str
    latitude: float
    longitude: float
    airport_type: str