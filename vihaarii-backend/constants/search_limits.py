"""Airport lookup and final answer limits, independent of provider fetch sizes."""

# Named places can have multiple origin airports. The flight API takes one destination.
MAX_ORIGIN_AIRPORTS = 1
MAX_DESTINATION_AIRPORTS = 1

# GPS-based origin searches use only the nearest airport.
MAX_GPS_ORIGIN_AIRPORTS = 1
AIRPORT_SEARCH_RADIUS_KM = 150

MAX_DISPLAY_FLIGHTS = 3
MAX_DISPLAY_HOTELS = 3
