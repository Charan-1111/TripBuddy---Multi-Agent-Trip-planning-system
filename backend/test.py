import unittest

from fastapi import FastAPI

from logic.nearest_airports import find_nearby_airports
from models import Airport
from tools.flight_tool import  parse_route


class FindNearbyAirportsTest(unittest.TestCase):
    def test_uses_airports_from_app_state(self):
        app = FastAPI()
        app.state.airports = [
            Airport("Delhi Airport", "DEL", 28.5562, 77.1, True),
            Airport("Mumbai Airport", "BOM", 19.0896, 72.8656, True),
            Airport("Bengaluru Airport", "BLR", 13.1986, 77.7066, True),
            Airport("Unscheduled Airport", "UNS", 28.61, 77.2, False),
            Airport("Airport Without IATA", None, 28.61, 77.2, True),
        ]

        nearby = find_nearby_airports(
            (18.9907, 73.1168),
            app.state.airports,
            limit=2,
        )

        self.assertEqual(
            [airport.iata_code for airport, _ in nearby],
            ["DEL", "BOM"],
        )
        self.assertLess(nearby[0][1], nearby[1][1])

    def test_excludes_airports_beyond_max_radius(self):
        airports = [
            Airport("Nearby Airport", "NEAR", 0, 1, True),
            Airport("Distant Airport", "FAR", 0, 2, True),
        ]

        nearby = find_nearby_airports(
            (0, 0),
            airports,
            limit=2,
            max_radius=150,
        )

        self.assertEqual(
            [airport.iata_code for airport, _ in nearby],
            ["NEAR"],
        )



if __name__ == "__main__":
    unittest.main()
