import { computeRemainingBudget } from "../src/utils/travelIntent";
import { SafeMarkdown } from "../src/components/studio/SafeMarkdown";
import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import {
  classifyTravelResponse,
  hydrateTripFromBackend,
  cleanHotelResearchSnippet,
  formatFlightTimestamp,
  validateSafeHttpUrl,
  validateItinerary,
  validateTravelApiResponse,
} from "../src/utils/travelResponse";
import { conversationReducer } from "../src/hooks/useTravelConversation";
import { createEmptyConversation } from "../src/utils/conversationStorage";
import { FlightResultsSection } from "../src/components/studio/FlightResultsSection";
import { HotelResultsSection } from "../src/components/studio/HotelResultsSection";
import { DEFAULT_FLIGHT_CAPABILITIES } from "../src/utils/flightCapabilities";
import type {
  FlightProviderResult,
  FlightStatus,
  HotelResearchResult,
  TravelIntent,
} from "../src/components/studio/types";

function makeSampleIntent(overrides: Partial<TravelIntent> = {}): TravelIntent {
  return {
    origin: "Mumbai",
    destination: "Rome",
    departure_date: "2027-01-15",
    return_date: "2027-01-20",
    trip_type: "ROUND_TRIP",
    adults: 2,
    children: 0,
    infants: 0,
    total_budget: "200000.00",
    currency: "INR",
    cabin_class: "ECONOMY",
    travel_style: "STANDARD",
    non_stop: null,
    flight_budget: null,
    hotel_budget: null,
    ...overrides,
  };
}

function makeSampleFlight(): FlightStatus {
  return {
    airline: "Air India",
    flight_number: "AI193",
    status: "scheduled",
    departure: {
      airport: "Chhatrapati Shivaji International",
      iata: "BOM",
      terminal: "2",
      gate: "G12",
      scheduled_time: "2026-12-20T00:25:00+05:30",
      delay_minutes: 0,
    },
    arrival: {
      airport: "Leonardo Da Vinci (Fiumicino)",
      iata: "FCO",
      terminal: "3",
      gate: null,
      scheduled_time: "2026-12-20T05:05:00+01:00",
      delay_minutes: 15,
    },
  };
}

function makeSampleHotel(): HotelResearchResult {
  return {
    title: "Best Boutique Hotels Near Termini",
    url: "https://www.example.com/rome-stays?sort=price",
    description: "Curated walkable neighborhoods with quiet double rooms.",
    relevance_score: 0.94,
  };
}

function makeRawEnvelope(overrides: Record<string, unknown> = {}) {
  return {
    success: true,
    thread_id: "user_struct_1",
    answer: "## Trip Summary\nRome itinerary ready.",
    travel_intent: makeSampleIntent(),
    clarification_required: false,
    missing_fields: [],
    flight_results: null,
    hotel_results: null,
    itinerary: {
      destination: "Rome, Italy",
      duration_days: 5,
      currency: "INR",
      days: [
        {
          day: 1,
          title: "Arrival in Rome",
          activities: [
            {
              time: "10:00",
              name: "Check in and espresso walk",
              location: "Monti",
              estimated_cost: "1500.00",
            },
          ],
        },
      ],
      estimated_total_cost: "185000.00",
      recommendations: ["Book Colosseum timed entry in advance."],
    },
    llm_calls: 3,
    ...overrides,
  };
}

test("1 & 2 & 3: handles successful structured flight and hotel searches together and individually", () => {
  const raw = makeRawEnvelope({
    flight_results: {
      provider: "aviationstack",
      status: "SUCCESS",
      results: [makeSampleFlight()],
      errors: [],
    },
    hotel_results: {
      provider: "tavily",
      status: "SUCCESS",
      results: [makeSampleHotel()],
      errors: [],
    },
  });

  const classified = classifyTravelResponse(raw, 200);
  assert.equal(classified.kind, "completed");
  if (classified.kind !== "completed") return;

  assert.equal(classified.trip.flightResults?.status, "SUCCESS");
  assert.equal(classified.trip.flightResults?.results[0]?.flight_number, "AI193");
  assert.equal(classified.trip.hotelResults?.status, "SUCCESS");
  assert.equal(classified.trip.hotelResults?.results[0]?.title, "Best Boutique Hotels Near Termini");

  const flightHtml = renderToStaticMarkup(
    createElement(FlightResultsSection, {
      flightResults: classified.trip.flightResults,
    }),
  );
  assert.match(flightHtml, /Air India/);
  assert.match(flightHtml, /Flight AI193/);
  assert.match(flightHtml, /BOM/);
  assert.match(flightHtml, /FCO/);
  assert.match(flightHtml, /Terminal 2/);
  assert.match(flightHtml, /Gate G12/);
  assert.match(flightHtml, /On time/);
  assert.match(flightHtml, /Delayed 15m/);
  assert.match(flightHtml, /Fares not included/);
  assert.doesNotMatch(flightHtml, /Book Now|₹\d/i);

  const hotelHtml = renderToStaticMarkup(
    createElement(HotelResultsSection, {
      hotelResults: classified.trip.hotelResults,
    }),
  );
  assert.match(hotelHtml, /Best Boutique Hotels Near Termini/);
  assert.match(hotelHtml, /example\.com/);
  assert.match(hotelHtml, /target="_blank"/);
  assert.match(hotelHtml, /rel="noopener noreferrer"/);
  assert.match(hotelHtml, /Web Research/);
  assert.doesNotMatch(hotelHtml, /0\.94|★|stars/i);
});

test("4: handles PARTIAL_SUCCESS with warning banner and valid records preserved", () => {
  const raw = makeRawEnvelope({
    flight_results: {
      provider: "aviationstack",
      status: "PARTIAL_SUCCESS",
      results: [makeSampleFlight()],
      errors: [
        {
          code: "RETURN_LEG_UNAVAILABLE",
          message: "Return flight lookup timed out for the second leg.",
          source: "aviationstack",
        },
      ],
    },
  });

  const validated = validateTravelApiResponse(raw);
  assert.ok(validated?.flight_results);
  assert.equal(validated.flight_results.status, "PARTIAL_SUCCESS");
  assert.equal(validated.flight_results.results.length, 1);

  const html = renderToStaticMarkup(
    createElement(FlightResultsSection, {
      flightResults: validated.flight_results,
    }),
  );
  assert.match(html, /role="status"/);
  assert.match(html, /Partial flight results loaded/);
  assert.match(html, /Return flight lookup timed out/);
  assert.match(html, /Flight AI193/);
});

test("5: handles FAILED provider status with user-friendly error and no leaked stack trace or API keys", () => {
  const raw = makeRawEnvelope({
    hotel_results: {
      provider: "tavily",
      status: "FAILED",
      results: [],
      errors: [
        {
          code: "AUTH_ERROR",
          message:
            'Traceback (most recent call last): File "/app/backend/tools/tavily.py", line 42 api_key=tvly-secret-12345',
          source: "tavily",
        },
      ],
    },
  });

  const validated = validateTravelApiResponse(raw);
  assert.equal(validated?.hotel_results?.status, "FAILED");

  const html = renderToStaticMarkup(
    createElement(HotelResultsSection, {
      hotelResults: validated?.hotel_results,
    }),
  );
  assert.match(html, /role="alert"/);
  assert.match(html, /Hotel research could not be completed/);
  assert.doesNotMatch(html, /Traceback|tvly-secret-12345|\/app\/backend/);
});

test("6: handles NO_RESULTS cleanly with empty state", () => {
  const raw = makeRawEnvelope({
    flight_results: {
      provider: "aviationstack",
      status: "NO_RESULTS",
      results: [],
      errors: [],
    },
  });

  const validated = validateTravelApiResponse(raw);
  assert.equal(validated?.flight_results?.status, "NO_RESULTS");

  const html = renderToStaticMarkup(
    createElement(FlightResultsSection, {
      flightResults: validated?.flight_results,
    }),
  );
  assert.match(html, /role="status"/);
  assert.match(html, /No matching flight status records were returned for this route\./);
  assert.doesNotMatch(html, /No flights are available for your selected dates/i);
});

test("7: null provider results indicate unexecuted service and render nothing", () => {
  const raw = makeRawEnvelope({
    flight_results: null,
    hotel_results: null,
  });

  const classified = classifyTravelResponse(raw, 200);
  assert.equal(classified.kind, "completed");
  if (classified.kind !== "completed") return;

  assert.equal(classified.trip.flightResults, null);
  assert.equal(classified.trip.hotelResults, null);

  const flightHtml = renderToStaticMarkup(
    createElement(FlightResultsSection, {
      flightResults: classified.trip.flightResults,
    }),
  );
  const hotelHtml = renderToStaticMarkup(
    createElement(HotelResultsSection, {
      hotelResults: classified.trip.hotelResults,
    }),
  );
  assert.equal(flightHtml, "");
  assert.equal(hotelHtml, "");
});

test("8: handles malformed provider payloads and mixed valid/malformed records without silent failure", () => {
  // Invalid top-level shape and unrecognized status must map to FAILED, never NO_RESULTS or SUCCESS
  const badPayload = validateTravelApiResponse(
    makeRawEnvelope({
      flight_results: {
        provider: "aviationstack",
        status: "INVALID_ENUM",
        results: [],
        errors: [],
      },
      hotel_results: "not-an-object" as unknown,
    }),
  );
  assert.equal(badPayload?.flight_results?.status, "FAILED");
  assert.equal(badPayload?.flight_results?.errors[0]?.code, "MALFORMED_PROVIDER_STATUS");
  assert.equal(badPayload?.hotel_results, null);
  assert.equal(badPayload?.legacy_hotel_results_text, "not-an-object");

  const nonObjectPayload = validateTravelApiResponse(
    makeRawEnvelope({
      flight_results: ["bad-array"],
      hotel_results: {
        provider: "tavily",
        status: "SUCCESS",
        results: [{ bad: true }, { notATitle: 123 }],
        errors: [],
      },
    }),
  );
  assert.equal(nonObjectPayload?.flight_results?.status, "FAILED");
  assert.equal(nonObjectPayload?.hotel_results?.status, "FAILED");

  // Mixed valid + malformed records preserves valid items and flags PARTIAL_SUCCESS
  const mixedPayload = validateTravelApiResponse(
    makeRawEnvelope({
      flight_results: {
        provider: "aviationstack",
        status: "SUCCESS",
        results: [makeSampleFlight(), { broken: true }],
        errors: [],
      },
    }),
  );
  assert.equal(mixedPayload?.flight_results?.status, "PARTIAL_SUCCESS");
  assert.equal(mixedPayload?.flight_results?.results.length, 1);
  assert.equal(mixedPayload?.flight_results?.results[0]?.flight_number, "AI193");
});

test("9: renders records with missing optional fields cleanly without null/undefined/NaN text", () => {
  const sparseFlight: FlightStatus = {
    airline: null,
    flight_number: null,
    status: null,
    departure: {
      airport: null,
      iata: "BOM",
      terminal: null,
      gate: null,
      scheduled_time: null,
      delay_minutes: null,
    },
    arrival: {
      airport: null,
      iata: null,
      terminal: null,
      gate: null,
      scheduled_time: null,
      delay_minutes: null,
    },
  };

  const providerResult: FlightProviderResult = {
    provider: "aviationstack",
    status: "SUCCESS",
    data_type: "FLIGHT_STATUS",
    capabilities: { ...DEFAULT_FLIGHT_CAPABILITIES },
    results: [sparseFlight],
    errors: [],
  };

  const html = renderToStaticMarkup(
    createElement(FlightResultsSection, { flightResults: providerResult }),
  );
  assert.match(html, /Airline unavailable/);
  assert.match(html, /Flight number unavailable/);
  assert.match(html, /Status unknown/);
  assert.match(html, /TBD/);
  assert.doesNotMatch(html, /\bnull\b|\bundefined\b|\bNaN\b/);
  assert.doesNotMatch(html, /Terminal |Gate /);
});

test("10 & 11: clarification-required response avoids stale provider results and follow-up reuses thread_id", () => {
  let conv = createEmptyConversation();
  const initialCompleted = validateTravelApiResponse(
    makeRawEnvelope({
      thread_id: "thread_keep_99",
      flight_results: {
        provider: "aviationstack",
        status: "SUCCESS",
        results: [makeSampleFlight()],
        errors: [],
      },
    }),
  )!;
  const firstClassified = classifyTravelResponse(initialCompleted, 200);
  assert.equal(firstClassified.kind, "completed");
  if (firstClassified.kind === "completed") {
    conv = conversationReducer(conv, {
      type: "COMPLETED",
      data: firstClassified.data,
      trip: firstClassified.trip,
    });
  }
  assert.equal(conv.flightResults?.results.length, 1);

  const clarificationResp = classifyTravelResponse(
    {
      success: true,
      thread_id: "thread_keep_99",
      answer: "Which departure date do you want for your modified trip?",
      travel_intent: makeSampleIntent({ departure_date: null }),
      clarification_required: true,
      missing_fields: ["departure_date"],
      flight_results: null,
      hotel_results: null,
      itinerary: null,
      llm_calls: 1,
    },
    200,
  );
  assert.equal(clarificationResp.kind, "clarification");
  if (clarificationResp.kind === "clarification") {
    conv = conversationReducer(conv, {
      type: "CLARIFICATION",
      data: clarificationResp.data,
    });
  }

  assert.equal(conv.status, "awaiting_clarification");
  assert.equal(conv.threadId, "thread_keep_99");
  assert.equal(conv.flightResults, null);
  assert.equal(conv.hotelResults, null);
});

test("12: hotel research succeeds when flight search fails", () => {
  const raw = makeRawEnvelope({
    flight_results: {
      provider: "aviationstack",
      status: "FAILED",
      results: [],
      errors: [{ code: "UPSTREAM_502", message: "Flight provider temporarily down." }],
    },
    hotel_results: {
      provider: "tavily",
      status: "SUCCESS",
      results: [makeSampleHotel()],
      errors: [],
    },
  });

  const classified = classifyTravelResponse(raw, 200);
  assert.equal(classified.kind, "completed");
  if (classified.kind !== "completed") return;

  const flightHtml = renderToStaticMarkup(
    createElement(FlightResultsSection, {
      flightResults: classified.trip.flightResults,
    }),
  );
  const hotelHtml = renderToStaticMarkup(
    createElement(HotelResultsSection, {
      hotelResults: classified.trip.hotelResults,
    }),
  );

  assert.match(flightHtml, /Flight provider temporarily down/);
  assert.match(hotelHtml, /Best Boutique Hotels Near Termini/);
});

test("13: preserves original airport/ISO timezone offsets without browser conversion", () => {
  assert.deepEqual(formatFlightTimestamp("2026-12-20T00:25:00+00:00"), {
    dateLabel: "20 Dec",
    timeLabel: "00:25",
    timezoneLabel: "UTC",
  });
  assert.deepEqual(formatFlightTimestamp("2026-12-20T00:25:00Z"), {
    dateLabel: "20 Dec",
    timeLabel: "00:25",
    timezoneLabel: "UTC",
  });
  assert.deepEqual(formatFlightTimestamp("2026-12-20T23:45:00-05:00"), {
    dateLabel: "20 Dec",
    timeLabel: "23:45",
    timezoneLabel: "UTC-05:00",
  });
  assert.deepEqual(formatFlightTimestamp("2026-12-20T14:15:00+0530"), {
    dateLabel: "20 Dec",
    timeLabel: "14:15",
    timezoneLabel: "UTC+05:30",
  });
  assert.deepEqual(formatFlightTimestamp("2026-12-20T09:10:00"), {
    dateLabel: "20 Dec",
    timeLabel: "09:10",
    timezoneLabel: null,
  });
});

test("14: rejects unsafe external URLs and escapes untrusted provider HTML text", () => {
  assert.equal(validateSafeHttpUrl("javascript:alert(1)"), null);
  assert.equal(validateSafeHttpUrl("data:text/html,<script>alert(1)</script>"), null);
  assert.equal(validateSafeHttpUrl("vbscript:msgbox(1)"), null);
  assert.equal(validateSafeHttpUrl("/relative/path"), null);
  assert.deepEqual(validateSafeHttpUrl("https://www.booking.com/hotel/it/rome.html"), {
    href: "https://www.booking.com/hotel/it/rome.html",
    hostname: "booking.com",
  });

  const validated = validateTravelApiResponse(
    makeRawEnvelope({
      hotel_results: {
        provider: "tavily",
        status: "SUCCESS",
        results: [
          {
            title: "Suspicious Stay",
            url: "javascript:alert('xss')",
            description: "<script>alert('xss')</script> Quiet stay near station.",
            relevance_score: 0.7,
          },
        ],
        errors: [],
      },
    }),
  );
  assert.equal(validated?.hotel_results?.results[0]?.url, "");

  const html = renderToStaticMarkup(
    createElement(HotelResultsSection, {
      hotelResults: validated?.hotel_results,
    }),
  );
  assert.doesNotMatch(html, /<a\b/i);
  assert.doesNotMatch(html, /javascript:/i);
  assert.match(html, /External source link unavailable/);
  assert.match(html, /&lt;script&gt;alert\(&#x27;xss&#x27;\)&lt;\/script&gt;/);
});

test("15: explicit legacy string compatibility adapter does not fabricate structured records", () => {
  const legacyRaw = makeRawEnvelope({
    flight_results: "Airline: Air India\nFlight: AI193\nStatus: scheduled",
    hotel_results: "1. **Hotel Sun International**\nhttps://example.com/sun",
  });

  const classified = classifyTravelResponse(legacyRaw, 200);
  assert.equal(classified.kind, "completed");
  if (classified.kind !== "completed") return;

  assert.equal(classified.data.flight_results, null);
  assert.equal(classified.data.hotel_results, null);
  assert.match(classified.trip.legacyFlightResultsText ?? "", /Flight: AI193/);
  assert.match(classified.trip.legacyHotelResultsText ?? "", /Hotel Sun International/);

  const flightHtml = renderToStaticMarkup(
    createElement(FlightResultsSection, {
      flightResults: classified.trip.flightResults,
      legacyText: classified.trip.legacyFlightResultsText,
    }),
  );
  const hotelHtml = renderToStaticMarkup(
    createElement(HotelResultsSection, {
      hotelResults: classified.trip.hotelResults,
      legacyText: classified.trip.legacyHotelResultsText,
    }),
  );

  assert.match(flightHtml, /Legacy Format/);
  assert.match(hotelHtml, /Legacy Format/);
});

test("16: renders loading skeletons and responsive grid classes with accessible landmarks", () => {
  const loadingFlightHtml = renderToStaticMarkup(
    createElement(FlightResultsSection, { isLoading: true }),
  );
  const loadingHotelHtml = renderToStaticMarkup(
    createElement(HotelResultsSection, { isLoading: true }),
  );
  assert.match(loadingFlightHtml, /aria-busy="true"/);
  assert.match(loadingFlightHtml, /tb-flights-stays-grid/);
  assert.match(loadingHotelHtml, /aria-busy="true"/);
  assert.match(loadingHotelHtml, /tb-hotels-grid/);

  const populatedFlightHtml = renderToStaticMarkup(
    createElement(FlightResultsSection, {
      flightResults: {
        provider: "aviationstack",
        status: "SUCCESS",
        data_type: "FLIGHT_STATUS",
        capabilities: { ...DEFAULT_FLIGHT_CAPABILITIES },
        results: [makeSampleFlight()],
        errors: [],
      },
    }),
  );
  assert.match(populatedFlightHtml, /tb-flights-stays-grid/);
  assert.match(populatedFlightHtml, /tb-flight-leg-grid/);
  assert.match(populatedFlightHtml, /aria-label="Flight Status"/);
});

test("17: cleans scraped Markdown/UI noise and summarizes hotel excerpts concisely", () => {
  const dirty =
    "# HOTELS DAFFODILS ## Create account Image 5: Agoda Hero Banner Free cancellation on refundable rooms * Near [Connaught Place](https://example.com/cp) and central transit stations. November 2026 Mo Tu We Th Fr Sa Su 1 2 3 4";
  const cleaned = cleanHotelResearchSnippet(dirty, "HOTELS DAFFODILS | udChalo");
  assert.doesNotMatch(cleaned, /##|###|Create account|Image 5|Mo Tu We|https:\/\/example\.com/);
  assert.match(cleaned, /Free cancellation on refundable rooms/);
  assert.ok(cleaned.length <= 145);

  const html = renderToStaticMarkup(
    createElement(HotelResultsSection, {
      hotelResults: {
        provider: "tavily",
        status: "SUCCESS",
        results: [
          {
            title: "HOTELS DAFFODILS | udChalo",
            url: "https://www.udchalo.com/hotels/daffodils",
            description: dirty,
            relevance_score: null,
          },
        ],
        errors: [],
      },
    }),
  );
  assert.match(html, /tb-clamp-2/);
  assert.doesNotMatch(html, /Read full excerpt/);
});

test("Only structured research cards can create external links", () => {
  assert.equal(validateSafeHttpUrl("https://user:pass@example.org"), null);
  assert.equal(validateSafeHttpUrl("https://example.org/" + "x".repeat(2083)), null);
  const html = renderToStaticMarkup(createElement(SafeMarkdown, {
    markdown: "[Book here](https://example.org) <script>alert(1)</script>",
  }));
  assert.match(html, /Book here/);
  assert.doesNotMatch(html, /href=|<script>/);
});

test("Keeps server timing and drops invalid minute values", () => {
  const result = validateItinerary({
    destination: "Goa",
    days: [{ day: 1, date: "2030-03-01", activities: [
      { name: "Museum", duration_minutes: 180, transfer_minutes: 20 },
      { name: "Walk", duration_minutes: -5, transfer_minutes: "10" },
    ] }],
  });
  assert.equal(result?.days[0].date, "2030-03-01");
  const stops = result?.days[0].activities;
  assert.equal(stops?.[0].duration_minutes, 180);
  assert.equal(stops?.[0].transfer_minutes, 20);
  assert.equal(stops?.[1].duration_minutes, undefined);
  assert.equal(stops?.[1].transfer_minutes, undefined);
});

test("Uses group totals and preserves local overnight arrival offsets", () => {
  const overnight = {
    departure: "2030-03-01T23:00:00+05:30",
    arrival: "2030-03-02T07:00:00+04:00",
  };
  const response = validateTravelApiResponse(makeRawEnvelope({
    itinerary: {
      destination: "Goa",
      days: [{
        day: 1,
        activities: [{
          name: "Train",
          cost_scope: "PER_PERSON",
          estimated_cost: "10.25",
          group_cost: "41.00",
          overnight,
          transfer_minutes: 30,
        }],
      }],
    },
  }));
  assert.ok(response);
  const stop = hydrateTripFromBackend(response).days[0].stops[0];
  assert.equal(stop.costInr, 41);
  assert.equal(stop.perPersonCost, 10.25);
  assert.equal(stop.overnight?.arrival, overnight.arrival);
  assert.equal(stop.travelMinutesToNext, 30);
});

test("Preserves advisory visit warnings during trip hydration", () => {
  const response = validateTravelApiResponse(makeRawEnvelope({
    itinerary: {
      destination: "Goa",
      days: [{ day: 1, activities: [{
        name: "Museum",
        duration_minutes: 10,
        duration_status: "ESTIMATED",
        duration_warning: "Consider allowing 60 minutes.",
      }] }],
    },
  }));
  assert.ok(response);
  const stop = hydrateTripFromBackend(response).days[0].stops[0];
  assert.equal(stop.durationStatus, "ESTIMATED");
  assert.equal(stop.durationWarning, "Consider allowing 60 minutes.");
});

test("Keeps directed schedule estimates and travel warnings", () => {
  const message = "Confirm check-in and checkout with the hotel.";
  const response = validateTravelApiResponse(makeRawEnvelope({
    itinerary: {
      destination: "Goa",
      feasibility: { issues: [{ field: "days", severity: "WARNING", message }] },
      days: [{ day: 1, activities: [{
        name: "Museum",
        route_to_next: {
          origin_place_id: "a", destination_place_id: "b", duration_seconds: 601,
          distance_meters: 4000, travel_mode: "DRIVING",
        },
      }] }],
    },
  }));
  assert.ok(response);
  const trip = hydrateTripFromBackend(response);
  assert.equal(trip.days[0].stops[0].routeToNext?.duration_seconds, 601);
  assert.deepEqual(trip.scheduleWarnings, [message]);
});

test("Uses reconciled costs and hides incomplete or mismatched totals", () => {
  function hydrate(status: string, missing: string[], currency = "INR") {
    const response = validateTravelApiResponse(makeRawEnvelope({
      itinerary: {
        ...makeRawEnvelope().itinerary,
        estimated_total_cost: "1",
        budget_assessment: {
          currency,
          status,
          missing_categories: missing,
          known_cost: "17000",
          estimated_cost: "9000",
          verified_cost: "8000",
          remaining_budget: "8000",
        },
      },
    }));
    assert.ok(response);
    return hydrateTripFromBackend(response);
  }

  const partial = hydrate("PARTIALLY_VERIFIED", ["flight"]);
  assert.equal(partial.apiEstimatedTotal, null);
  assert.equal(partial.budgetAssessment?.known_cost, 17000);
  assert.equal(partial.budgetAssessment?.remaining_budget, null);
  const complete = hydrate("WITHIN_ESTIMATED_BUDGET", []);
  assert.equal(complete.apiEstimatedTotal, 17000);
  assert.equal(complete.budgetAssessment?.remaining_budget, 8000);
  assert.equal(hydrate("WITHIN_ESTIMATED_BUDGET", [], "USD").apiEstimatedTotal, null);
});

test("Compares a group total with the entire party's per-person budget", () => {
  const intent = makeSampleIntent({
    total_budget: "1000",
    total_budget_scope: "PER_PERSON",
    adults: 2,
    children: 1,
    infants: 1,
    currency: "INR",
  });
  assert.equal(computeRemainingBudget(intent, 3500, "INR")?.remaining, 500);
});
