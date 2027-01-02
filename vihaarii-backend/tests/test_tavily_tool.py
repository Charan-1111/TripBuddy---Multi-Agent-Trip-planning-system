import os
import unittest
from unittest.mock import patch

import httpx

from graph import TravelState
from agents.hotel import build_hotel_query, hotel_agent
from models import TravelIntent
from tools import tavily_search

RECORD = {"title": " Hotel ", "url": "https://example.org/stay", "score": 0.8,
          "snippet": "Close to the station"}


class HotelTests(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.dict(os.environ, TAVILY_API_KEY="test"))
        self.post = self.enterContext(patch("tools.tavily_tool.httpx.post"))

    def respond(self, data, status=200):
        self.post.return_value = httpx.Response(
            status, json=data, request=httpx.Request("POST", "https://api.tavily.com/search")
        )
        return tavily_search("Hotels")

    def test_invalid_requests_never_reach_provider(self):
        for query, limit in [(" ", 5), ("x" * 401, 5), ("x", -1), ("x", 21), ("x", True)]:
            self.assertEqual(tavily_search(query, limit).errors[0].code, "INVALID_SEARCH_REQUEST")
        del os.environ["TAVILY_API_KEY"]
        self.assertEqual(tavily_search("Hotels").errors[0].code, "API_NOT_CONFIGURED")
        self.post.assert_not_called()

    def test_http_failures(self):
        for status, code in [(401, "AUTHENTICATION_FAILED"), (403, "AUTHENTICATION_FAILED"),
                             (429, "RATE_LIMITED"), (500, "PROVIDER_ERROR")]:
            result = self.respond({"detail": "secret"}, status)
            self.assertEqual(result.status, "FAILED")
            self.assertEqual(result.errors[0].code, code)
            self.assertNotIn("secret", result.model_dump_json())

    def test_transport_failures(self):
        for error, code in [(httpx.ReadTimeout, "PROVIDER_TIMEOUT"),
                            (httpx.ConnectError, "NETWORK_ERROR"),
                            (RuntimeError, "PROVIDER_ERROR")]:
            self.post.side_effect = error("secret")
            result = tavily_search("Hotels")
            self.assertEqual(result.errors[0].code, code)
            self.assertNotIn("secret", result.model_dump_json())

    def test_malformed_and_empty_results(self):
        for payload in [None, [], {}, {"results": {}}, {"results": None}]:
            self.assertEqual(self.respond(payload).errors[0].code, "INVALID_RESPONSE")
        self.assertEqual(self.respond({"results": []}).status, "NO_RESULTS")
        self.assertEqual(self.respond({"results": [None]}).status, "FAILED")
        self.post.return_value = httpx.Response(200, text="bad", request=httpx.Request("POST", "https://example.org"))
        self.assertEqual(tavily_search("Hotels").errors[0].code, "INVALID_RESPONSE")

    def test_partial_results(self):
        invalid = [[], None, dict(RECORD, title=" "), dict(RECORD, title="x" * 301),
                   dict(RECORD, url="javascript:alert(1)"), dict(RECORD, url="ftp://example.org"),
                   dict(RECORD, url="https://user:pass@example.org"),
                   dict(RECORD, content="x" * 4001), dict(RECORD, content=[]),
                   dict(RECORD, score=-1), dict(RECORD, score=1.1), dict(RECORD, score=True)]
        result = self.respond({"results": invalid + [RECORD]})
        self.assertEqual(result.status, "PARTIAL_SUCCESS")
        self.assertEqual(len(result.errors), len(invalid))
        self.assertEqual(result.results[0].title, "Hotel")
        self.assertEqual(result.results[0].description, RECORD["snippet"])

    def test_family_query_and_serialization(self):
        self.respond({"results": [RECORD]})
        intent = dict(destination="New Delhi", adults=2, children=1, infants=2, rooms=2,
                      room_type="double", departure_date="2030-01-01", return_date="2030-01-04",
                      hotel_budget=10000, currency="INR", hotel_budget_scope="PER_PERSON")
        result = hotel_agent(TravelState(travel_intent=intent, request_id="test"))["hotel_results"]
        self.assertEqual(result["status"], "SUCCESS")
        self.assertEqual(result["results"][0]["url"], RECORD["url"])
        self.assertEqual(self.post.call_args.kwargs["json"]["query"],
                         "Hotels in New Delhi for 2 adults, 1 child, 2 infants in 2 rooms "
                         "room type: double from 2030-01-01 until 2030-01-04 "
                         "standard accommodation within 10000 INR per person for the stay")
        self.assertEqual(build_hotel_query(TravelIntent(destination="Goa", adults=1)),
                         "Hotels in Goa for 1 adult standard accommodation")
