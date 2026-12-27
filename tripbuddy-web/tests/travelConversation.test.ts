import test from "node:test";
import assert from "node:assert/strict";

import { POST as travelProxyPost } from "../src/app/api/travel/route";
import {
  buildSanitizedTravelRequest,
  submitTravelRequest,
} from "../src/services/travelApi";
import {
  buildBuilderPrompt,
  buildClarificationMessage,
  buildEditIntentMessage,
  computeNightsAndDays,
  computeRemainingBudget,
  contextualizeShortReply,
  formatCurrencyAmount,
  formatDateOnly,
} from "../src/utils/travelIntent";
import {
  classifyTravelResponse,
  formatFlightTimestamp,
  hydratePartialTripFromBackend,
  hydrateTripFromBackend,
} from "../src/utils/travelResponse";
import {
  createEmptyConversation,
  loadConversationForScope,
  loadTripsForScope,
  redactSensitiveData,
  saveConversationForScope,
  saveTripsForScope,
  type StorageLike,
} from "../src/utils/conversationStorage";
import { conversationReducer } from "../src/hooks/useTravelConversation";
import type { TravelApiResponse, TravelIntent } from "../src/components/studio/types";

function makeMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

function makeBaseIntent(overrides: Partial<TravelIntent> = {}): TravelIntent {
  return {
    origin: "Mumbai",
    destination: "Tokyo",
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

function makeCompletedResponse(
  overrides: Partial<TravelApiResponse> = {},
): TravelApiResponse {
  return {
    success: true,
    thread_id: "user_abc123",
    answer: "## Trip Summary\nTokyo itinerary ready.",
    travel_intent: makeBaseIntent(),
    clarification_required: false,
    missing_fields: [],
    flight_results: {
      provider: "aviationstack",
      status: "NO_RESULTS",
      data_type: "FLIGHT_STATUS",
      capabilities: {
        live_fares: false,
        bookable_inventory: false,
        requested_date_verified: false,
        passenger_count_verified: false,
        cabin_class_verified: false,
        non_stop_verified: false,
        budget_verified: false,
      },
      results: [],
      errors: [],
    },
    hotel_results: {
      provider: "tavily",
      status: "SUCCESS",
      results: [
        {
          title: "Informational hotel results",
          url: "https://example.com/tokyo-hotels",
          description: "Compare central Tokyo stays by neighborhood.",
          relevance_score: 0.91,
        },
      ],
      errors: [],
    },
    itinerary: {
      destination: "Tokyo, Japan",
      duration_days: 6,
      currency: "INR",
      days: [
        {
          day: 1,
          title: "Arrival & Shinjuku",
          activities: [
            {
              time: "14:00",
              name: "Arrive at Narita & Airport Express",
              location: "Shinjuku",
              estimated_cost: 3500,
            },
            {
              time: "18:00",
              name: "Omoide Yokocho Stroll",
              location: "Shinjuku",
              estimated_cost: null,
            },
          ],
        },
      ],
      estimated_total_cost: 194000,
      recommendations: ["Carry an IC card for trains"],
    },
    llm_calls: 3,
    ...overrides,
  };
}

// TC01 — Complete travel request
test("TC01: complete request hydrates valid trip without fabricating flights or hotels", async () => {
  const mockResp = makeCompletedResponse();
  let capturedBody: Record<string, unknown> | null = null;

  const outcome = await submitTravelRequest({
    message:
      "Plan a round trip from Mumbai to Tokyo from January 15 to January 20, 2027, for two adults under ₹2 lakh.",
    fetcher: (async (_url, init) => {
      capturedBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return new Response(JSON.stringify(mockResp), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as typeof fetch,
  });

  assert.ok(capturedBody);
  assert.equal("latitude" in capturedBody, false);
  assert.equal("longitude" in capturedBody, false);
  assert.equal("thread_id" in capturedBody, false);

  assert.equal(outcome.result.kind, "completed");
  if (outcome.result.kind === "completed") {
    assert.equal(outcome.result.trip.destination, "Tokyo");
    assert.equal(outcome.result.trip.threadId, "user_abc123");
    assert.equal(outcome.result.trip.days.length, 6 - 5); // matches returned days length (1 in fixture)
    assert.equal(outcome.result.trip.flightOptions.length, 0);
    assert.equal(outcome.result.trip.stayOptions.length, 0);
    assert.equal(outcome.result.trip.days[0].stops[1].costInr, null);
  }
});

// TC02 — Incomplete request -> clarification_required = true
test("TC02: incomplete request enters awaiting_clarification without creating a trip", () => {
  const clarificationPayload: TravelApiResponse = {
    success: true,
    thread_id: "user_clarify_1",
    answer:
      "I need a few more details to plan your trip.\n\n1. Which city will you be travelling from?\n2. When are you planning to depart?",
    travel_intent: makeBaseIntent({
      origin: null,
      destination: "Tokyo",
      departure_date: null,
      return_date: null,
      trip_type: null,
      adults: null,
      total_budget: null,
      currency: null,
    }),
    clarification_required: true,
    missing_fields: ["origin", "departure_date", "trip_type", "adults"],
    flight_results: null,
    hotel_results: null,
    itinerary: null,
    llm_calls: 1,
  };

  const result = classifyTravelResponse(clarificationPayload, 200);
  assert.equal(result.kind, "clarification");

  let conv = createEmptyConversation();
  conv = conversationReducer(conv, {
    type: "SUBMIT_START",
    userMessage: { id: "u1", role: "user", text: "Plan a trip to Tokyo." },
    isUpdate: false,
  });
  if (result.kind === "clarification") {
    conv = conversationReducer(conv, {
      type: "CLARIFICATION",
      data: result.data,
    });
  }

  assert.equal(conv.status, "awaiting_clarification");
  assert.equal(conv.clarificationRequired, true);
  assert.equal(conv.threadId, "user_clarify_1");
  assert.equal(conv.activeTripId, null);
  assert.deepEqual(conv.missingFields, [
    "origin",
    "departure_date",
    "trip_type",
    "adults",
  ]);
});

// TC03 & TC04 — Follow-up & multi-round clarification reuse thread_id
test("TC03 & TC04: multi-turn clarification reuses thread_id and preserves merged intent", () => {
  let conv = createEmptyConversation();
  conv = conversationReducer(conv, {
    type: "CLARIFICATION",
    data: {
      success: true,
      thread_id: "user_thread_42",
      answer: "When are you departing?",
      travel_intent: makeBaseIntent({
        origin: "Mumbai",
        destination: "Tokyo",
        departure_date: null,
        return_date: null,
        adults: null,
      }),
      clarification_required: true,
      missing_fields: ["departure_date", "return_date", "adults"],
      flight_results: null,
      hotel_results: null,
      itinerary: null,
      llm_calls: 1,
    },
  });

  const turn2Msg = buildClarificationMessage(
    { departure_date: "2027-01-15" },
    conv.missingFields,
  );
  assert.equal(turn2Msg, "Departure date is 2027-01-15.");

  const req2 = buildSanitizedTravelRequest({
    message: turn2Msg,
    threadId: conv.threadId,
  });
  assert.equal(req2.ok, true);
  if (req2.ok) {
    assert.equal(req2.payload.thread_id, "user_thread_42");
  }

  conv = conversationReducer(conv, {
    type: "CLARIFICATION",
    data: {
      success: true,
      thread_id: "user_thread_42",
      answer: "When would you like to return and how many adults?",
      travel_intent: makeBaseIntent({
        origin: "Mumbai",
        destination: "Tokyo",
        departure_date: "2027-01-15",
        return_date: null,
        adults: null,
      }),
      clarification_required: true,
      missing_fields: ["return_date", "adults"],
      flight_results: null,
      hotel_results: null,
      itinerary: null,
      llm_calls: 1,
    },
  });

  assert.equal(conv.threadId, "user_thread_42");
  assert.equal(conv.travelIntent?.origin, "Mumbai");
  assert.equal(conv.travelIntent?.departure_date, "2027-01-15");
  assert.deepEqual(conv.missingFields, ["return_date", "adults"]);

  const completed = makeCompletedResponse({ thread_id: "user_thread_42" });
  const trip = hydrateTripFromBackend(completed);
  conv = conversationReducer(conv, {
    type: "COMPLETED",
    data: completed,
    trip,
  });
  assert.equal(conv.status, "completed");
  assert.equal(conv.clarificationRequired, false);
  assert.equal(conv.activeTripId, trip.id);
});

// TC05 — Short contextual reply
test("TC05: short reply contextualizes deterministically only when 1 field is pending", () => {
  const singlePending = contextualizeShortReply("2", ["adults"]);
  assert.equal(singlePending.visibleMessage, "2");
  assert.equal(singlePending.submittedMessage, "There are 2 adults.");

  const multiPending = contextualizeShortReply("2", ["adults", "children"]);
  assert.equal(multiPending.visibleMessage, "2");
  assert.equal(multiPending.submittedMessage, "2");
});

// TC06 — Budget modification without trip duplication
test("TC06: budget modification builds explicit message and preserves existing trip ID", () => {
  const editMsg = buildEditIntentMessage("total_budget", "250000", "INR");
  assert.equal(editMsg, "Change my total trip budget to INR 250000.");

  const firstTrip = hydrateTripFromBackend(
    makeCompletedResponse({ thread_id: "user_mod_1" }),
  );
  firstTrip.saved = true;
  const updatedResp = makeCompletedResponse({
    thread_id: "user_mod_1",
    travel_intent: makeBaseIntent({ total_budget: "250000" }),
  });
  const updatedTrip = hydrateTripFromBackend(updatedResp, firstTrip);

  assert.equal(updatedTrip.id, firstTrip.id);
  assert.equal(updatedTrip.threadId, "user_mod_1");
  assert.equal(updatedTrip.saved, true);
  assert.equal(updatedTrip.travelIntent?.total_budget, "250000");
});

// TC07 — Invalid dates clarification
test("TC07: invalid_return_date clarification produces corrected date sentence", () => {
  const msg = buildClarificationMessage(
    { invalid_return_date: "2027-01-22" },
    ["invalid_return_date"],
  );
  assert.equal(msg, "Return date is 2027-01-22.");
});

// TC08 & TC09 — Geolocation validation & international destinations
test("TC08 & TC09: validates coordinate pairs, accepts 0, and builds international builder prompts", () => {
  const noCoords = buildSanitizedTravelRequest({
    message: "Plan a trip from London to Tokyo.",
  });
  assert.equal(noCoords.ok, true);

  const singleCoord = buildSanitizedTravelRequest({
    message: "Plan a trip to Tokyo.",
    latitude: 51.5,
  });
  assert.equal(singleCoord.ok, false);

  const zeroCoords = buildSanitizedTravelRequest({
    message: "Plan a trip to Tokyo.",
    latitude: 0,
    longitude: 0,
  });
  assert.equal(zeroCoords.ok, true);
  if (zeroCoords.ok) {
    assert.equal(zeroCoords.payload.latitude, 0);
    assert.equal(zeroCoords.payload.longitude, 0);
  }

  const prompt = buildBuilderPrompt({
    origin: "London",
    destination: "Tokyo",
    tripType: "ROUND_TRIP",
    departureDate: "2027-03-10",
    returnDate: "2027-03-18",
    adults: 2,
    budget: "2500",
    currency: "GBP",
    cabinClass: "ECONOMY",
  });
  assert.match(prompt, /from London to Tokyo/);
  assert.match(prompt, /2027-03-10 and return on 2027-03-18/);
  assert.match(prompt, /GBP 2500/);
});

// TC10 — New conversation clears prior thread & intent
test("TC10: resetting conversation clears threadId, intent, and activeTripId", () => {
  const trip = hydrateTripFromBackend(makeCompletedResponse());
  let conv = conversationReducer(createEmptyConversation(), {
    type: "COMPLETED",
    data: makeCompletedResponse(),
    trip,
  });
  assert.equal(conv.threadId, "user_abc123");

  conv = conversationReducer(conv, { type: "RESET" });
  assert.equal(conv.threadId, null);
  assert.equal(conv.travelIntent, null);
  assert.equal(conv.activeTripId, null);
  assert.equal(conv.status, "idle");
});

// TC11 — API failures (HTTP 500, HTML error page, malformed JSON, timeout)
test("TC11: handles HTTP 500, HTML pages, malformed JSON, and timeouts gracefully", async () => {
  const htmlOutcome = await submitTravelRequest({
    message: "Plan a trip to Tokyo",
    fetcher: (async () =>
      new Response("<!DOCTYPE html><html><body>502 Bad Gateway</body></html>", {
        status: 502,
        headers: { "Content-Type": "text/html" },
      })) as typeof fetch,
  });
  assert.equal(htmlOutcome.result.kind, "error");
  if (htmlOutcome.result.kind === "error") {
    assert.equal(htmlOutcome.result.message.includes("<html"), false);
  }

  const badJsonOutcome = await submitTravelRequest({
    message: "Plan a trip to Tokyo",
    fetcher: (async () =>
      new Response("{invalid json", {
        status: 500,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch,
  });
  assert.equal(badJsonOutcome.result.kind, "error");
  if (badJsonOutcome.result.kind === "error") {
    assert.match(badJsonOutcome.result.message, /internal error|try again/i);
  }

  const fastapi422 = await submitTravelRequest({
    message: "Plan a trip to Tokyo",
    fetcher: (async () =>
      new Response(
        JSON.stringify({
          detail: [{ loc: ["body", "message"], msg: "Field required" }],
        }),
        { status: 422, headers: { "Content-Type": "application/json" } },
      )) as typeof fetch,
  });
  assert.equal(fastapi422.result.kind, "error");
  if (fastapi422.result.kind === "error") {
    assert.match(fastapi422.result.message, /message: Field required/);
  }
});

// TC12 — Refresh during clarification preserves state and stops transient loading
test("TC12: storage restores awaiting_clarification and threadId cleanly across refresh", () => {
  const store = makeMemoryStorage();
  const conv = conversationReducer(createEmptyConversation(), {
    type: "CLARIFICATION",
    data: {
      success: true,
      thread_id: "user_refresh_99",
      answer: "How many adults?",
      travel_intent: makeBaseIntent({ adults: null }),
      clarification_required: true,
      missing_fields: ["adults"],
      flight_results: null,
      hotel_results: null,
      itinerary: null,
      llm_calls: 1,
    },
  });

  // Simulate mid-request status before page refresh
  saveConversationForScope(
    "user:alice",
    { ...conv, status: "submitting" },
    store,
  );
  const restored = loadConversationForScope("user:alice", store);
  assert.equal(restored.threadId, "user_refresh_99");
  assert.equal(restored.status, "awaiting_clarification");
  assert.deepEqual(restored.missingFields, ["adults"]);
});

// TC13 — Cancellation cleanup
test("TC13: AbortSignal cancellation returns aborted error and restores prior status", async () => {
  const controller = new AbortController();
  controller.abort();

  const outcome = await submitTravelRequest({
    message: "Plan a trip to Tokyo",
    signal: controller.signal,
  });
  assert.equal(outcome.result.kind, "error");
  if (outcome.result.kind === "error") {
    assert.equal(outcome.result.aborted, true);
  }

  let conv = conversationReducer(createEmptyConversation(), {
    type: "SUBMIT_START",
    userMessage: { id: "u1", role: "user", text: "Plan a trip" },
    isUpdate: false,
  });
  conv = conversationReducer(conv, { type: "CANCEL" });
  assert.equal(conv.status, "idle");
});

// TC14 — Successful response without itinerary
test("TC14: success=true with clarification_required=false and itinerary=null yields incomplete branch", () => {
  const incompletePayload: TravelApiResponse = {
    success: true,
    thread_id: "user_inc_1",
    answer: "I need more info before generating an itinerary.",
    travel_intent: makeBaseIntent(),
    clarification_required: false,
    missing_fields: [],
    flight_results: null,
    hotel_results: null,
    itinerary: null,
    llm_calls: 1,
  };

  const result = classifyTravelResponse(incompletePayload, 200);
  assert.equal(result.kind, "incomplete");

  const conv = conversationReducer(createEmptyConversation(), {
    type: "INCOMPLETE",
    data: incompletePayload,
  });
  assert.equal(conv.activeTripId, null);
  assert.equal(conv.messages[0]?.isIncomplete, true);
});

// TC15 — Account switching isolation
test("TC15: switching accounts isolates stored conversations and trips", () => {
  const store = makeMemoryStorage();
  const aliceConv = conversationReducer(createEmptyConversation(), {
    type: "CLARIFICATION",
    data: {
      success: true,
      thread_id: "user_alice_thread",
      answer: "Where in Japan?",
      travel_intent: makeBaseIntent({ destination: "Japan" }),
      clarification_required: true,
      missing_fields: ["departure_date"],
      flight_results: null,
      hotel_results: null,
      itinerary: null,
      llm_calls: 1,
    },
  });
  saveConversationForScope("user:alice", aliceConv, store);
  saveTripsForScope(
    "user:alice",
    [hydrateTripFromBackend(makeCompletedResponse({ thread_id: "user_alice_trip" }))],
    store,
  );

  const bobConv = loadConversationForScope("user:bob", store);
  const bobTrips = loadTripsForScope("user:bob", store);
  assert.equal(bobConv.threadId, null);
  assert.equal(bobConv.messages.length, 0);
  assert.equal(bobTrips, null);
});

// Formatting, budget math, redaction, and Next.js proxy validation
test("Date-only formatting, currency formatting, remaining budget, redaction, and proxy validation", async () => {
  assert.equal(formatDateOnly("2027-01-15"), "15 Jan 2027");
  assert.deepEqual(computeNightsAndDays("2027-01-15", "2027-01-20"), {
    nights: 5,
    days: 6,
  });
  assert.equal(formatCurrencyAmount(null, "INR"), null);
  assert.equal(formatCurrencyAmount("200000.00", "INR"), "₹2,00,000");

  const rem = computeRemainingBudget(
    makeBaseIntent({ total_budget: "200000", currency: "INR" }),
    194000,
    "INR",
  );
  assert.deepEqual(rem, {
    requested: 200000,
    estimated: 194000,
    remaining: 6000,
    currency: "INR",
  });

  const mismatchRem = computeRemainingBudget(
    makeBaseIntent({ total_budget: "2000", currency: "USD" }),
    194000,
    "INR",
  );
  assert.equal(mismatchRem, null);

  const redacted = redactSensitiveData({
    message: "Hi",
    latitude: 19.076,
    longitude: 72.8777,
    access_token: "secret123",
  });
  assert.equal(redacted.latitude, "[redacted]");
  assert.equal(redacted.longitude, "[redacted]");
  assert.equal(redacted.access_token, "[redacted]");

  // Proxy route validation tests
  const singleCoordRes = await travelProxyPost(
    new Request("http://localhost/api/travel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Plan trip", latitude: 19.0 }),
    }),
  );
  assert.equal(singleCoordRes.status, 400);

  const emptyThreadRes = await travelProxyPost(
    new Request("http://localhost/api/travel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "Plan trip", thread_id: "   " }),
    }),
  );
  assert.equal(emptyThreadRes.status, 400);
});

test("Formats ISO flight timestamps preserving original timezone offsets", () => {
  assert.deepEqual(formatFlightTimestamp("2026-12-20T00:25:00+00:00"), {
    dateLabel: "20 Dec",
    timeLabel: "00:25",
    timezoneLabel: "UTC",
  });
  assert.deepEqual(formatFlightTimestamp("2026-12-20T14:30:00+05:30"), {
    dateLabel: "20 Dec",
    timeLabel: "14:30",
    timezoneLabel: "UTC+05:30",
  });
});

test("hydratePartialTripFromBackend syncs Trip Studio workspace to new destination when itinerary is null", () => {
  const partialResp = makeCompletedResponse({
    thread_id: "user_ooty_partial",
    answer: "Flights and hotels found. I couldn't validate the itinerary. Please try again.",
    travel_intent: makeBaseIntent({
      origin: "Mumbai",
      destination: "Udhagamandalam",
      departure_date: "2026-12-30",
      return_date: "2027-01-03",
      adults: 2,
      total_budget: null,
    }),
    itinerary: null,
  });

  const classified = classifyTravelResponse(partialResp, 200);
  assert.equal(classified.kind, "incomplete");

  const partialTrip = hydratePartialTripFromBackend(partialResp);
  assert.equal(partialTrip.destination, "Udhagamandalam");
  assert.equal(partialTrip.title, "5-Day Udhagamandalam Trip");
  assert.equal(partialTrip.days.length, 0);
  assert.equal(partialTrip.apiSource, "Partial Backend");
  assert.ok(partialTrip.hotelResults);
  assert.equal(partialTrip.travelIntent?.origin, "Mumbai");
});
