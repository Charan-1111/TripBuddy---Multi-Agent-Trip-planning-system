import test from "node:test";
import assert from "node:assert/strict";
import {
  attachCoordsToTrip,
  hasValidCoords,
  haversineKm,
  looksLikeHotelAnchor,
} from "../src/utils/mapGeo";
import {
  buildGoogleMapsDayUrl,
  buildGoogleMapsLegUrl,
  estimateDayRouteSync,
  formatDurationShort,
  getLegCacheKey,
  optimizeDayStops,
  type RouteCacheMap,
} from "../src/utils/mapRouting";
import { hydrateTripFromBackend, validateTravelApiResponse } from "../src/utils/travelResponse";
import type { DayPlan, StopItem, Trip } from "../src/components/studio/types";

function makeMinimalTrip(destination: string, stops: StopItem[]): Trip {
  return {
    id: `test-${destination.toLowerCase()}`,
    destination,
    locationLabel: destination,
    title: `${destination} Test Trip`,
    dateRange: "Nov 1 – Nov 5, 2026",
    status: "upcoming",
    artwork: "temple",
    depCityCode: "BOM",
    arrCityCode: "DEL",
    travelerMode: "Couple",
    vibes: [],
    days: [{ day: 1, title: "Day 1", stops }],
    selectedFlightId: "",
    flightOptions: [],
    selectedStayId: "",
    stayOptions: [],
    squad: [{ id: "m1", name: "You", initials: "YO", color: "#EA6542" }],
    consensus: [],
    polls: [],
    expenses: [],
    settledKeys: [],
  };
}

function makeStop(partial: Partial<StopItem> & { id: string; title: string }): StopItem {
  return {
    time: "10:00",
    category: "Sightseeing",
    neighborhood: "City Center",
    tip: "Note",
    costInr: 0,
    booked: false,
    x: 50,
    y: 50,
    ...partial,
  };
}

test("attachCoordsToTrip resolves hotel anchors, curated venues, and respects 85km radius guard", () => {
  const stops: StopItem[] = [
    makeStop({ id: "s1", title: "Check-in & rest", neighborhood: "Hotel" }),
    makeStop({ id: "s2", title: "Visit Red Fort", neighborhood: "Red Fort" }),
    // Chapora is a Goa venue — must NOT match inside a Delhi trip (> 85km guard)
    makeStop({ id: "s3", title: "Chapora Ridge Walk", neighborhood: "Chapora" }),
    // Explicit backend coordinates are preserved
    makeStop({
      id: "s4",
      title: "Custom Roastery",
      neighborhood: "Khan Market",
      lat: 28.6001,
      lng: 77.227,
      resolvedName: "Khan Espresso",
    }),
  ];

  const hydrated = attachCoordsToTrip(makeMinimalTrip("Delhi", stops), {});
  const out = hydrated.days[0].stops;

  assert.equal(looksLikeHotelAnchor(out[0]), true);
  assert.equal(out[0].lat, 28.6476);
  assert.equal(out[0].lng, 77.1897);

  assert.equal(out[1].lat, 28.6562);
  assert.equal(out[1].lng, 77.241);

  assert.equal(hasValidCoords(out[2]), false);

  assert.equal(out[3].lat, 28.6001);
  assert.equal(out[3].resolvedName, "Khan Espresso");
});

test("hydrateTripFromBackend parses optional backend activity coordinates cleanly", () => {
  const raw = {
    success: true,
    thread_id: "user_map_test",
    answer: "Sample plan",
    clarification_required: false,
    missing_fields: [],
    flight_results: null,
    hotel_results: null,
    llm_calls: 1,
    itinerary: {
      destination: "Kyoto, Japan",
      duration_days: 1,
      currency: "INR",
      days: [
        {
          day: 1,
          title: "Day 1: Higashiyama",
          activities: [
            {
              time: "09:00",
              name: "Kiyomizu-dera Temple",
              location: "Higashiyama",
              estimated_cost: 900,
              lat: 34.9949,
              lng: 135.785,
              resolved_name: "Kiyomizu-dera Historic Temple",
            },
            {
              time: "18:00",
              name: "Check-in & Dinner",
              location: "Hotel",
              estimated_cost: 0,
              is_hotel_anchor: true,
            },
          ],
        },
      ],
    },
  };

  const validated = validateTravelApiResponse(raw);
  assert.ok(validated);
  const trip = hydrateTripFromBackend(validated);

  assert.equal(trip.days[0].stops[0].lat, 34.9949);
  assert.equal(trip.days[0].stops[0].resolvedName, "Kiyomizu-dera Historic Temple");
  assert.equal(trip.days[0].stops[1].isHotelAnchor, true);
  assert.equal(trip.days[0].stops[1].lat, 35.0037);
});

test("estimateDayRouteSync classifies stay/walking/driving legs and respects OSRM cache", () => {
  const day: DayPlan = {
    day: 1,
    title: "Delhi Core",
    stops: [
      makeStop({ id: "a", title: "Hotel Breakfast", neighborhood: "Hotel", lat: 28.6476, lng: 77.1897 }),
      makeStop({ id: "b", title: "Hotel Briefing", neighborhood: "Hotel", lat: 28.6476, lng: 77.1897 }),
      makeStop({ id: "c", title: "Karol Bagh Market", neighborhood: "Karol Bagh", lat: 28.6518, lng: 77.1908 }),
      makeStop({ id: "d", title: "Qutub Minar", neighborhood: "Mehrauli", lat: 28.5245, lng: 77.1855 }),
    ],
  };

  const est = estimateDayRouteSync(day);
  assert.equal(est.source, "estimate");
  assert.equal(est.legs.length, 3);
  assert.equal(est.legs[0].samePlace, true);
  assert.equal(est.legs[0].mode, "stay");
  assert.equal(est.legs[1].mode, "walking");
  assert.equal(est.legs[2].mode, "driving");
  assert.ok(est.distanceKm > 10);

  const key = getLegCacheKey(day);
  const cache: RouteCacheMap = {
    [key]: {
      key,
      source: "osrm",
      distanceKm: 19.4,
      durationMinutes: 46,
      coords: [
        [77.1897, 28.6476],
        [77.1855, 28.5245],
      ],
      legs: est.legs,
    },
  };
  const cached = estimateDayRouteSync(day, cache);
  assert.equal(cached.source, "osrm");
  assert.equal(cached.distanceKm, 19.4);
  assert.equal(formatDurationShort(46), "46 min");
  assert.equal(formatDurationShort(75), "1h 15m");
});

test("buildGoogleMapsDayUrl & buildGoogleMapsLegUrl deduplicate hotel stops and encode travelmode", () => {
  const day: DayPlan = {
    day: 1,
    title: "Route",
    stops: [
      makeStop({ id: "s1", title: "Hotel A", lat: 28.6476, lng: 77.1897 }),
      makeStop({ id: "s2", title: "Hotel A Breakfast", lat: 28.6476, lng: 77.1897 }),
      makeStop({ id: "s3", title: "Red Fort", lat: 28.6562, lng: 77.241 }),
      makeStop({ id: "s4", title: "India Gate", lat: 28.6129, lng: 77.2295 }),
    ],
  };

  const url = buildGoogleMapsDayUrl(day);
  assert.ok(url);
  assert.match(url, /origin=28\.647600%2C77\.189700/);
  assert.match(url, /destination=28\.612900%2C77\.229500/);
  assert.match(url, /waypoints=28\.656200%2C77\.241000/);

  const legUrl = buildGoogleMapsLegUrl(day.stops[2], day.stops[3], "walking");
  assert.ok(legUrl);
  assert.match(legUrl, /travelmode=walking/);
});

test("optimizeDayStops keeps first and last stops fixed and shortens zigzag middle path", () => {
  // Zigzag: North -> South -> North2 -> South2
  const zigzag: StopItem[] = [
    makeStop({ id: "first", title: "Start (North)", lat: 28.66, lng: 77.22 }),
    makeStop({ id: "mid-far", title: "Far South", lat: 28.52, lng: 77.18 }),
    makeStop({ id: "mid-near", title: "Near North", lat: 28.655, lng: 77.225 }),
    makeStop({ id: "last", title: "Finish (South)", lat: 28.51, lng: 77.18 }),
  ];

  const distBefore =
    haversineKm(zigzag[0].lat!, zigzag[0].lng!, zigzag[1].lat!, zigzag[1].lng!) +
    haversineKm(zigzag[1].lat!, zigzag[1].lng!, zigzag[2].lat!, zigzag[2].lng!) +
    haversineKm(zigzag[2].lat!, zigzag[2].lng!, zigzag[3].lat!, zigzag[3].lng!);

  const { stops: optimized, savedKm } = optimizeDayStops(zigzag);
  assert.equal(optimized[0].id, "first");
  assert.equal(optimized[optimized.length - 1].id, "last");
  assert.equal(optimized[1].id, "mid-near");
  assert.equal(optimized[2].id, "mid-far");
  assert.ok(savedKm > 5);

  const distAfter =
    haversineKm(optimized[0].lat!, optimized[0].lng!, optimized[1].lat!, optimized[1].lng!) +
    haversineKm(optimized[1].lat!, optimized[1].lng!, optimized[2].lat!, optimized[2].lng!) +
    haversineKm(optimized[2].lat!, optimized[2].lng!, optimized[3].lat!, optimized[3].lng!);
  assert.ok(distAfter < distBefore);
});

test("Manali regression: named check-in neighborhood resolves instead of defaultHotel hijack and sets dynamic tripHotelAnchor", () => {
  const trip = makeMinimalTrip("Manali", [
    makeStop({
      id: "m-s1",
      title: "Check-in at Hotel Ridge View (suggested)",
      neighborhood: "Simsa Village, Manali",
    }),
    makeStop({
      id: "m-s2",
      title: "Evening stroll & shopping",
      neighborhood: "Manali Mall Road",
    }),
    makeStop({
      id: "m-s3",
      title: "Dinner at a local Himachali restaurant",
      neighborhood: "Old Manali",
    }),
    makeStop({
      id: "m-s4",
      title: "Morning breakfast",
      neighborhood: "Hotel",
    }),
    makeStop({
      id: "m-s5",
      title: "Local dinner",
      neighborhood: "Nearby restaurant",
    }),
  ]);

  const hydrated = attachCoordsToTrip(trip, {});
  const stops = hydrated.days[0].stops;

  // Stop 1 resolves to Simsa Village (NOT Old Manali Cottage 32.2564) and becomes tripHotelAnchor
  assert.equal(stops[0].isHotelAnchor, true);
  assert.equal(stops[0].lat, 32.2215);
  assert.equal(stops[0].lng, 77.1846);

  // Stop 2 resolves to Mall Road
  assert.equal(stops[1].lat, 32.242);
  assert.equal(stops[1].lng, 77.1885);

  // Stop 3 resolves to Old Manali
  assert.equal(stops[2].lat, 32.2564);
  assert.equal(stops[2].lng, 77.1753);

  // Stop 4 ("Hotel") and Stop 5 ("Nearby restaurant") inherit dynamic Simsa Village anchor
  assert.equal(stops[3].isHotelAnchor, true);
  assert.equal(stops[3].lat, 32.2215);
  assert.equal(stops[3].lng, 77.1846);
  assert.equal(stops[4].isHotelAnchor, true);
  assert.equal(stops[4].lat, 32.2215);
  assert.equal(stops[4].lng, 77.1846);

  // Day route covers ~4-7 km road estimate across Manali instead of 0 km
  const route = estimateDayRouteSync(hydrated.days[0]);
  assert.ok(route.distanceKm > 4);
});
