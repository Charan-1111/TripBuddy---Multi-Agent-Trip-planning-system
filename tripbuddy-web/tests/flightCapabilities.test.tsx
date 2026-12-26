import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import {
  DEFAULT_FLIGHT_CAPABILITIES,
  getFlightDisclaimers,
  getFlightDisplayPolicy,
} from "../src/utils/flightCapabilities";
import {
  classifyTravelResponse,
  normalizeFlightCapabilities,
  normalizeFlightProviderResult,
  validateTravelApiResponse,
} from "../src/utils/travelResponse";
import {
  createEmptyConversation,
  loadConversationForScope,
  loadTripsForScope,
  saveConversationForScope,
  saveTripsForScope,
  type StorageLike,
} from "../src/utils/conversationStorage";
import { conversationReducer } from "../src/hooks/useTravelConversation";
import { FlightResultsSection } from "../src/components/studio/FlightResultsSection";
import { TravelChatMessage } from "../src/components/studio/TravelChatMessage";
import type {
  FlightCapabilities,
  FlightProviderResult,
  FlightStatus,
  TravelIntent,
} from "../src/components/studio/types";

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, val) => store.set(key, val),
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

function makeSampleFlight(): FlightStatus {
  return {
    airline: "Example Airlines",
    flight_number: "EX123",
    status: "scheduled",
    departure: {
      airport: "Rajiv Gandhi International Airport",
      iata: "HYD",
      terminal: "1",
      gate: null,
      scheduled_time: "2027-03-15T08:30:00+05:30",
      delay_minutes: null,
    },
    arrival: {
      airport: "Goa International Airport",
      iata: "GOI",
      terminal: null,
      gate: null,
      scheduled_time: "2027-03-15T10:00:00+05:30",
      delay_minutes: null,
    },
  };
}

function makeIntent(): TravelIntent {
  return {
    origin: "Hyderabad",
    destination: "Goa",
    departure_date: "2027-03-15",
    return_date: "2027-03-19",
    trip_type: "ROUND_TRIP",
    adults: 2,
    children: 0,
    infants: 0,
    total_budget: "60000",
    currency: "INR",
    cabin_class: "ECONOMY",
    travel_style: "STANDARD",
    non_stop: true,
    flight_budget: null,
    hotel_budget: null,
  };
}

function makeFlightProviderPayload(
  overrides: Partial<FlightProviderResult> = {},
): FlightProviderResult {
  return {
    provider: "aviationstack",
    status: "SUCCESS",
    data_type: "FLIGHT_STATUS",
    capabilities: { ...DEFAULT_FLIGHT_CAPABILITIES },
    results: [makeSampleFlight()],
    errors: [],
    ...overrides,
  };
}

test("normalizeFlightCapabilities handles all-false, all-true, mixed, missing, null, and malformed non-boolean values strictly", () => {
  assert.deepEqual(
    normalizeFlightCapabilities(DEFAULT_FLIGHT_CAPABILITIES),
    DEFAULT_FLIGHT_CAPABILITIES,
  );

  const allTrue: FlightCapabilities = {
    live_fares: true,
    bookable_inventory: true,
    requested_date_verified: true,
    passenger_count_verified: true,
    cabin_class_verified: true,
    non_stop_verified: true,
    budget_verified: true,
  };
  assert.deepEqual(normalizeFlightCapabilities(allTrue), allTrue);

  assert.deepEqual(
    normalizeFlightCapabilities({
      live_fares: false,
      requested_date_verified: true,
      non_stop_verified: true,
    }),
    {
      live_fares: false,
      bookable_inventory: false,
      requested_date_verified: true,
      passenger_count_verified: false,
      cabin_class_verified: false,
      non_stop_verified: true,
      budget_verified: false,
    },
  );

  // Missing / null / empty object
  assert.deepEqual(normalizeFlightCapabilities(undefined), DEFAULT_FLIGHT_CAPABILITIES);
  assert.deepEqual(normalizeFlightCapabilities(null), DEFAULT_FLIGHT_CAPABILITIES);
  assert.deepEqual(normalizeFlightCapabilities({}), DEFAULT_FLIGHT_CAPABILITIES);
  assert.deepEqual(normalizeFlightCapabilities([]), DEFAULT_FLIGHT_CAPABILITIES);

  // String / numeric / object / array truthy values must NEVER enable capabilities
  assert.deepEqual(
    normalizeFlightCapabilities({
      live_fares: "true",
      bookable_inventory: "false",
      requested_date_verified: 1,
      passenger_count_verified: 0,
      cabin_class_verified: {},
      non_stop_verified: [],
      budget_verified: "yes",
    }),
    DEFAULT_FLIGHT_CAPABILITIES,
  );
});

test("normalizeFlightProviderResult preserves FLIGHT_STATUS metadata, supports legacy responses, rejects unsupported data_type, and avoids mutating input", () => {
  const inputPayload = {
    provider: "aviationstack",
    status: "SUCCESS",
    data_type: "FLIGHT_STATUS",
    capabilities: {
      live_fares: false,
      bookable_inventory: false,
      requested_date_verified: false,
      passenger_count_verified: "true",
      cabin_class_verified: 1,
      non_stop_verified: false,
      budget_verified: false,
    },
    results: [makeSampleFlight()],
    errors: [],
  };
  const snapshotBefore = JSON.stringify(inputPayload);

  const normalized = normalizeFlightProviderResult(inputPayload);
  assert.equal(JSON.stringify(inputPayload), snapshotBefore);
  assert.equal(normalized.legacyText, null);
  assert.ok(normalized.structured);
  assert.equal(normalized.structured.data_type, "FLIGHT_STATUS");
  assert.equal(normalized.structured.capabilities.passenger_count_verified, false);
  assert.equal(normalized.structured.capabilities.cabin_class_verified, false);
  assert.equal(normalized.structured.results.length, 1);

  // Missing data_type & capabilities in legacy structured flight payload
  const legacyStructured = normalizeFlightProviderResult({
    provider: "aviationstack",
    status: "SUCCESS",
    results: [makeSampleFlight()],
    errors: [],
  });
  assert.ok(legacyStructured.structured);
  assert.equal(legacyStructured.structured.data_type, "FLIGHT_STATUS");
  assert.deepEqual(
    legacyStructured.structured.capabilities,
    DEFAULT_FLIGHT_CAPABILITIES,
  );
  assert.equal(legacyStructured.structured.results.length, 1);

  // Unsupported data_type must fail safely and never expose unverified records
  const unsupported = normalizeFlightProviderResult({
    provider: "amadeus",
    status: "SUCCESS",
    data_type: "FLIGHT_OFFERS",
    capabilities: {
      live_fares: true,
      bookable_inventory: true,
    },
    results: [makeSampleFlight()],
    errors: [],
  });
  assert.ok(unsupported.structured);
  assert.equal(unsupported.structured.status, "FAILED");
  assert.equal(unsupported.structured.results.length, 0);
  assert.equal(unsupported.structured.errors[0]?.code, "UNSUPPORTED_DATA_TYPE");
  assert.deepEqual(
    unsupported.structured.capabilities,
    DEFAULT_FLIGHT_CAPABILITIES,
  );

  // Legacy text response remains intact
  const legacyString = normalizeFlightProviderResult(
    "Flight EX123 HYD -> GOI scheduled at 08:30.",
  );
  assert.equal(legacyString.structured, null);
  assert.equal(
    legacyString.legacyText,
    "Flight EX123 HYD -> GOI scheduled at 08:30.",
  );
});

test("centralized flight display policy and disclaimers respond dynamically to capability combinations", () => {
  const defaultPolicy = getFlightDisplayPolicy(makeFlightProviderPayload());
  assert.equal(defaultPolicy.canShowVerifiedFares, false);
  assert.equal(defaultPolicy.canShowBookableInventory, false);
  assert.equal(defaultPolicy.canConfirmRequestedDate, false);

  const defaultDisclaimers = getFlightDisclaimers(makeFlightProviderPayload());
  assert.equal(defaultDisclaimers.heading, "Flight status");
  assert.match(defaultDisclaimers.summaryBanner, /selected dates/i);
  assert.match(defaultDisclaimers.summaryBanner, /ticket prices/i);
  assert.match(defaultDisclaimers.summaryBanner, /seat availability/i);

  // Mixed capabilities: requested date verified, fares and inventory still unverified
  const dateVerifiedDisclaimers = getFlightDisclaimers(
    makeFlightProviderPayload({
      capabilities: {
        ...DEFAULT_FLIGHT_CAPABILITIES,
        requested_date_verified: true,
      },
    }),
  );
  assert.doesNotMatch(dateVerifiedDisclaimers.summaryBanner, /selected dates/i);
  assert.match(dateVerifiedDisclaimers.summaryBanner, /Ticket prices/);
  assert.match(dateVerifiedDisclaimers.summaryBanner, /seat availability/i);

  // Mixed capabilities: date & fares verified, inventory still unverified
  const inventoryOnlyMissing = getFlightDisclaimers(
    makeFlightProviderPayload({
      capabilities: {
        ...DEFAULT_FLIGHT_CAPABILITIES,
        requested_date_verified: true,
        live_fares: true,
      },
    }),
  );
  assert.doesNotMatch(inventoryOnlyMissing.summaryBanner, /selected dates/i);
  assert.doesNotMatch(inventoryOnlyMissing.summaryBanner, /ticket prices/i);
  assert.match(inventoryOnlyMissing.summaryBanner, /Seat availability/);

  // Primary flags true, secondary preferences unverified
  const secondaryUnverified = getFlightDisclaimers(
    makeFlightProviderPayload({
      capabilities: {
        live_fares: true,
        bookable_inventory: true,
        requested_date_verified: true,
        passenger_count_verified: false,
        cabin_class_verified: false,
        non_stop_verified: true,
        budget_verified: true,
      },
    }),
  );
  assert.match(secondaryUnverified.summaryBanner, /passenger counts/i);
  assert.match(secondaryUnverified.summaryBanner, /cabin class/i);
});

test("FlightResultsSection handles all statuses cleanly without invented prices, booking links, or duplicate banners", () => {
  // 1. SUCCESS with all false capabilities
  const successHtml = renderToStaticMarkup(
    createElement(FlightResultsSection, {
      flightResults: makeFlightProviderPayload(),
    }),
  );
  assert.match(successHtml, /Flight status/);
  assert.match(successHtml, /Source: aviationstack/);
  assert.match(successHtml, /Example Airlines/);
  assert.match(successHtml, /Flight EX123/);
  assert.match(successHtml, /HYD/);
  assert.match(successHtml, /GOI/);
  assert.match(successHtml, /08:30/);
  assert.match(successHtml, /Record: 15 Mar · UTC\+05:30/);
  assert.match(
    successHtml,
    /These flight records are for reference\. Schedules for your selected dates, ticket prices, and seat availability have not been verified\./,
  );
  // Rendered only once in banner (not repeated 7 times or duplicated)
  assert.equal(
    successHtml.match(/These flight records are for reference\./g)?.length ?? 0,
    1,
  );
  assert.doesNotMatch(successHtml, /Book Now|₹\d|\$\d|Non-stop/i);

  // Even if live_fares & bookable_inventory are true on FLIGHT_STATUS, never fabricate fares or booking buttons
  const trueCapsHtml = renderToStaticMarkup(
    createElement(FlightResultsSection, {
      flightResults: makeFlightProviderPayload({
        capabilities: {
          live_fares: true,
          bookable_inventory: true,
          requested_date_verified: true,
          passenger_count_verified: true,
          cabin_class_verified: true,
          non_stop_verified: true,
          budget_verified: true,
        },
      }),
    }),
  );
  assert.doesNotMatch(trueCapsHtml, /Book Now|₹\d|\$\d|Non-stop/i);
  assert.match(trueCapsHtml, /Confirmed reservations must be completed directly with an airline/);

  // 2. NO_RESULTS & empty SUCCESS never claim "No flights are available for your selected dates"
  const noResultsHtml = renderToStaticMarkup(
    createElement(FlightResultsSection, {
      flightResults: makeFlightProviderPayload({
        status: "NO_RESULTS",
        results: [],
      }),
    }),
  );
  assert.match(
    noResultsHtml,
    /No matching flight status records were returned for this route\./,
  );
  assert.doesNotMatch(noResultsHtml, /No flights are available for your selected dates/i);

  const emptySuccessHtml = renderToStaticMarkup(
    createElement(FlightResultsSection, {
      flightResults: makeFlightProviderPayload({
        status: "SUCCESS",
        results: [],
      }),
    }),
  );
  assert.match(
    emptySuccessHtml,
    /No matching flight status records were returned for this route\./,
  );

  // 3. PARTIAL_SUCCESS preserves valid cards and error banner
  const partialHtml = renderToStaticMarkup(
    createElement(FlightResultsSection, {
      flightResults: makeFlightProviderPayload({
        status: "PARTIAL_SUCCESS",
        errors: [
          {
            code: "PARTIAL_TIMEOUT",
            message: "Secondary airport lookup timed out.",
            source: "aviationstack",
          },
        ],
      }),
    }),
  );
  assert.match(partialHtml, /Partial flight results loaded/);
  assert.match(partialHtml, /Secondary airport lookup timed out\./);
  assert.match(partialHtml, /Flight EX123/);

  // 4. FAILED preserves friendly error without implying route unavailable or sold out
  const failedHtml = renderToStaticMarkup(
    createElement(FlightResultsSection, {
      flightResults: makeFlightProviderPayload({
        status: "FAILED",
        results: [],
        errors: [
          {
            code: "PROVIDER_ERROR",
            message: "Unable to reach upstream status API.",
            source: "aviationstack",
          },
        ],
      }),
    }),
  );
  assert.match(
    failedHtml,
    /We couldn&#x27;t retrieve flight status information for this route right now\./,
  );
  assert.doesNotMatch(failedHtml, /sold out|does not operate/i);

  // 5. null returns empty
  assert.equal(
    renderToStaticMarkup(
      createElement(FlightResultsSection, { flightResults: null }),
    ),
    "",
  );
});

test("TravelChatMessage includes single capability notice alongside itinerary draft without duplicating flight cards", () => {
  const msgHtml = renderToStaticMarkup(
    createElement(TravelChatMessage, {
      onOpenTrip: () => {},
      message: {
        id: "ai-draft-1",
        role: "ai",
        text: "Your Goa trip is ready.",
        flightResults: makeFlightProviderPayload(),
        draft: {
          tripId: "trip-1",
          destination: "Goa",
          duration: 4,
          estInr: 52000,
          currency: "INR",
          recs: [],
        },
      },
    }),
  );
  assert.match(msgHtml, /Flight status:/);
  assert.match(msgHtml, /ticket prices, and seat availability have not been verified/);
  assert.equal(
    msgHtml.match(/ticket prices, and seat availability have not been verified/g)?.length ?? 0,
    1,
  );
});

test("capabilities and data_type survive storage persistence, restoration, legacy records, and trip switching without leakage", () => {
  const storage = createMemoryStorage();

  // Conversation A has requested_date_verified=true
  const convAResponse = validateTravelApiResponse({
    success: true,
    thread_id: "thread_A",
    answer: "Goa plan ready.",
    travel_intent: makeIntent(),
    clarification_required: false,
    missing_fields: [],
    flight_results: makeFlightProviderPayload({
      capabilities: {
        ...DEFAULT_FLIGHT_CAPABILITIES,
        requested_date_verified: true,
      },
    }),
    hotel_results: null,
    itinerary: {
      destination: "Goa, India",
      duration_days: 4,
      currency: "INR",
      days: [{ day: 1, title: "Arrive Goa", activities: [] }],
      estimated_total_cost: "50000",
      recommendations: [],
    },
    llm_calls: 2,
  })!;

  const classifiedA = classifyTravelResponse(convAResponse, 200);
  assert.equal(classifiedA.kind, "completed");
  if (classifiedA.kind !== "completed") return;

  let convA = createEmptyConversation();
  convA = conversationReducer(convA, {
    type: "COMPLETED",
    data: classifiedA.data,
    trip: classifiedA.trip,
  });

  saveConversationForScope("user:a@example.com", convA, storage);
  saveTripsForScope("user:a@example.com", [classifiedA.trip], storage);

  const restoredConvA = loadConversationForScope("user:a@example.com", storage);
  const restoredTripsA = loadTripsForScope("user:a@example.com", storage);

  assert.equal(restoredConvA.flightResults?.data_type, "FLIGHT_STATUS");
  assert.equal(
    restoredConvA.flightResults?.capabilities.requested_date_verified,
    true,
  );
  assert.equal(
    restoredConvA.messages[0]?.flightResults?.capabilities.requested_date_verified,
    true,
  );
  assert.equal(
    restoredTripsA?.[0]?.flightResults?.capabilities.requested_date_verified,
    true,
  );

  // Switch via ATTACH_TRIP to a second legacy trip without capabilities -> must NOT inherit convA capabilities!
  const legacyTripResp = classifyTravelResponse(
    {
      success: true,
      thread_id: "thread_B",
      answer: "Legacy trip.",
      travel_intent: makeIntent(),
      clarification_required: false,
      missing_fields: [],
      flight_results: {
        provider: "aviationstack",
        status: "SUCCESS",
        results: [makeSampleFlight()],
        errors: [],
      },
      hotel_results: null,
      itinerary: {
        destination: "Jaipur, India",
        duration_days: 3,
        currency: "INR",
        days: [{ day: 1, title: "Jaipur", activities: [] }],
        estimated_total_cost: "25000",
        recommendations: [],
      },
      llm_calls: 1,
    },
    200,
  );
  assert.equal(legacyTripResp.kind, "completed");
  if (legacyTripResp.kind !== "completed") return;

  const attachedB = conversationReducer(restoredConvA, {
    type: "ATTACH_TRIP",
    trip: legacyTripResp.trip,
  });
  assert.equal(attachedB.flightResults?.data_type, "FLIGHT_STATUS");
  assert.deepEqual(
    attachedB.flightResults?.capabilities,
    DEFAULT_FLIGHT_CAPABILITIES,
  );
  assert.equal(
    attachedB.flightResults?.capabilities.requested_date_verified,
    false,
  );

  // Legacy saved trip directly in storage without data_type/capabilities stays usable and defaults conservatively
  storage.setItem(
    "tripbuddy_trips_v2:user:legacy@example.com",
    JSON.stringify([
      {
        ...legacyTripResp.trip,
        flightResults: {
          provider: "aviationstack",
          status: "SUCCESS",
          results: [makeSampleFlight()],
          errors: [],
        },
      },
    ]),
  );
  const restoredLegacyTrips = loadTripsForScope(
    "user:legacy@example.com",
    storage,
  );
  assert.equal(restoredLegacyTrips?.[0]?.flightResults?.data_type, "FLIGHT_STATUS");
  assert.deepEqual(
    restoredLegacyTrips?.[0]?.flightResults?.capabilities,
    DEFAULT_FLIGHT_CAPABILITIES,
  );
});
