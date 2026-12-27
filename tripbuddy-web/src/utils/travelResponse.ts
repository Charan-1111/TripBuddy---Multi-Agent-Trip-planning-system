import type {
  ArtworkVariant,
  BudgetAssessment,
  CabinClass,
  DayPlan,
  FlightCapabilities,
  FlightEndpoint,
  FlightProviderResult,
  FlightStatus,
  HotelResearchResult,
  ProviderError,
  ProviderResult,
  ProviderStatus,
  SquadMember,
  TravelApiActivity,
  TravelApiDay,
  TravelApiItinerary,
  TravelApiResponse,
  TravelIntent,
  TravelResult,
  TravelStyle,
  Trip,
  TripType,
} from "../components/studio/types";
import { DEFAULT_FLIGHT_CAPABILITIES } from "./flightCapabilities";
import { attachCoordsToTrip } from "./mapGeo";
import {
  computeNightsAndDays,
  formatDateOnly,
  parseDecimalValue,
} from "./travelIntent";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asNullableString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function asNullableNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  return null;
}

function asNullableDecimal(value: unknown): number | string | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = parseDecimalValue(value);
    return parsed !== null ? value.trim() : null;
  }
  return null;
}

function normalizeTripType(value: unknown): TripType | null {
  if (value === "ONE_WAY" || value === "ROUND_TRIP") return value;
  return null;
}

function normalizeCabinClass(value: unknown): CabinClass | null {
  if (
    value === "ECONOMY" ||
    value === "PREMIUM_ECONOMY" ||
    value === "BUSINESS" ||
    value === "FIRST"
  ) {
    return value;
  }
  return null;
}

function normalizeTravelStyle(value: unknown): TravelStyle | null {
  if (value === "BUDGET" || value === "STANDARD" || value === "LUXURY") {
    return value;
  }
  return null;
}

export function validateTravelIntent(raw: unknown): TravelIntent | null {
  if (!isRecord(raw)) return null;
  return {
    origin: asNullableString(raw.origin),
    destination: asNullableString(raw.destination),
    departure_date: asNullableString(raw.departure_date),
    return_date: asNullableString(raw.return_date),
    trip_type: normalizeTripType(raw.trip_type),
    adults: asNullableNumber(raw.adults),
    children: asNullableNumber(raw.children),
    infants: asNullableNumber(raw.infants),
    total_budget_scope:
      raw.total_budget_scope === "PER_PERSON" || raw.total_budget_scope === "PER_GROUP"
        ? raw.total_budget_scope
        : null,
    total_budget: asNullableDecimal(raw.total_budget),
    currency: asNullableString(raw.currency),
    cabin_class: normalizeCabinClass(raw.cabin_class),
    travel_style: normalizeTravelStyle(raw.travel_style),
    non_stop: typeof raw.non_stop === "boolean" ? raw.non_stop : null,
    flight_budget: asNullableDecimal(raw.flight_budget),
    hotel_budget: asNullableDecimal(raw.hotel_budget),
  };
}

function normalizeMinutes(value: unknown, key: string, min: number) {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= 1440
    ? { [key]: value }
    : {};
}

function normalizeScheduleRoute(raw: unknown) {
  if (!isRecord(raw)) return undefined;
  const { origin_place_id, destination_place_id, duration_seconds, distance_meters, travel_mode } = raw;
  if (
    typeof origin_place_id !== "string" || typeof destination_place_id !== "string" ||
    typeof duration_seconds !== "number" || !Number.isInteger(duration_seconds) || duration_seconds < 0 ||
    typeof distance_meters !== "number" || !Number.isInteger(distance_meters) || distance_meters < 0 ||
    typeof travel_mode !== "string" || !["DRIVING", "WALKING", "CYCLING", "TRANSIT"].includes(travel_mode)
  ) return undefined;

  return { origin_place_id, destination_place_id, duration_seconds, distance_meters, travel_mode };
}

function validateActivity(raw: unknown): TravelApiActivity | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.name !== "string" || !raw.name.trim()) return null;
  const overnight = raw.overnight;
  const sourceIds = Array.isArray(raw.source_ids)
    ? raw.source_ids.filter(
        (id): id is string => typeof id === "string" && /^[a-f0-9]{32}:V[1-9]\d*$/.test(id),
      )
    : [];
  const latNum =
    raw.lat !== null && raw.lat !== undefined && raw.lat !== ""
      ? Number(raw.lat)
      : NaN;
  const lngNum =
    raw.lng !== null && raw.lng !== undefined && raw.lng !== ""
      ? Number(raw.lng)
      : NaN;

  return {
    time: typeof raw.time === "string" ? raw.time : "",
    name: raw.name.trim(),
    location: typeof raw.location === "string" ? raw.location.trim() : "",
    estimated_cost: asNullableDecimal(raw.estimated_cost),
    group_cost: asNullableDecimal(raw.group_cost),
    cost_scope: raw.cost_scope === "PER_PERSON" ? "PER_PERSON" : "PER_GROUP",
    source_ids: sourceIds,
    route_to_next: normalizeScheduleRoute(raw.route_to_next),
    hoursApplicable: isRecord(raw.verification)
      ? raw.verification.opening_hours !== "NOT_APPLICABLE"
      : raw.hoursApplicable !== false,
    duration_status:
      raw.duration_status === "MINIMUM_CHECKED" || raw.duration_status === "ESTIMATED"
        ? raw.duration_status
        : "UNVERIFIED",
    duration_warning:
      typeof raw.duration_warning === "string" ? raw.duration_warning.slice(0, 150) : undefined,
    ...(isRecord(overnight) &&
    typeof overnight.departure === "string" &&
    typeof overnight.arrival === "string"
      ? { overnight: { departure: overnight.departure, arrival: overnight.arrival } }
      : {}),
    ...normalizeMinutes(raw.duration_minutes, "duration_minutes", 1),
    ...normalizeMinutes(raw.transfer_minutes, "transfer_minutes", 0),
    ...(raw.hours_checked === true ? { hours_checked: true } : {}),
    ...(raw.transfer_checked === true ? { transfer_checked: true } : {}),
    ...(Number.isFinite(latNum) && Number.isFinite(lngNum)
      ? { lat: latNum, lng: lngNum }
      : {}),
    ...(typeof raw.resolved_name === "string" && raw.resolved_name.trim()
      ? { resolved_name: raw.resolved_name.trim() }
      : {}),
    ...(raw.is_hotel_anchor === true ? { is_hotel_anchor: true } : {}),
  };
}

function validateItineraryDay(raw: unknown, fallbackDay: number): TravelApiDay | null {
  if (!isRecord(raw)) return null;
  const rawActs = Array.isArray(raw.activities) ? raw.activities : [];
  const activities: TravelApiActivity[] = [];
  for (const act of rawActs) {
    const valid = validateActivity(act);
    if (valid) activities.push(valid);
  }
  const dayNum =
    typeof raw.day === "number" && Number.isInteger(raw.day) && raw.day >= 1
      ? raw.day
      : fallbackDay;
  return {
    day: dayNum,
    ...(typeof raw.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? { date: raw.date } : {}),
    title:
      typeof raw.title === "string" && raw.title.trim()
        ? raw.title.trim()
        : `Day ${dayNum}`,
    activities,
  };
}

function validateBudget(raw: unknown, currency: string): BudgetAssessment | null {
  if (!isRecord(raw) || raw.currency !== currency || typeof raw.status !== "string") return null;
  const missing = raw.missing_categories;
  if (!Array.isArray(missing) || !missing.every((item) => typeof item === "string")) return null;

  function amount(value: unknown) {
    const parsed = parseDecimalValue(asNullableDecimal(value));
    return parsed !== null && parsed >= 0 ? parsed : null;
  }

  const verified = amount(raw.verified_cost);
  const estimated = amount(raw.estimated_cost);
  const known = amount(raw.known_cost);
  if (verified === null || estimated === null || known === null) return null;

  const within = ["WITHIN_ESTIMATED_BUDGET", "WITHIN_VERIFIED_BUDGET"].includes(raw.status);
  return {
    currency,
    status: raw.status,
    verified_cost: verified,
    estimated_cost: estimated,
    known_cost: known,
    missing_categories: missing,
    remaining_budget: within && !missing.length ? amount(raw.remaining_budget) : null,
    budget_exceeded_by: raw.status === "OVER_BUDGET" ? amount(raw.budget_exceeded_by) : null,
  };
}

export function validateItinerary(raw: unknown): TravelApiItinerary | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.destination !== "string" || !raw.destination.trim()) {
    return null;
  }
  const issues = isRecord(raw.feasibility) ? raw.feasibility.issues : null;
  const scheduleWarnings = Array.isArray(issues)
    ? issues.filter((issue) => isRecord(issue) && issue.severity === "WARNING" && issue.field === "days")
        .map((issue) => issue.message)
    : raw.scheduleWarnings;
  const rawDays = Array.isArray(raw.days) ? raw.days : [];
  const days: TravelApiDay[] = [];
  for (let idx = 0; idx < rawDays.length; idx++) {
    const validDay = validateItineraryDay(rawDays[idx], idx + 1);
    if (validDay) days.push(validDay);
  }
  if (days.length === 0) return null;

  const durationDays =
    typeof raw.duration_days === "number" &&
    Number.isFinite(raw.duration_days) &&
    raw.duration_days >= 1
      ? raw.duration_days
      : days.length;

  const currency = asNullableString(raw.currency)?.toUpperCase() ?? "INR";
  const budget = validateBudget(raw.budget_assessment, currency);
  const complete = budget && !budget.missing_categories.length &&
    ["WITHIN_ESTIMATED_BUDGET", "WITHIN_VERIFIED_BUDGET", "NO_BUDGET"].includes(budget.status);
  const estimatedTotalCost = raw.budget_assessment === undefined
    ? parseDecimalValue(asNullableDecimal(raw.estimated_total_cost))
    : complete ? budget.known_cost : null;

  const recommendations = Array.isArray(raw.recommendations)
    ? raw.recommendations
        .filter((r): r is string => typeof r === "string" && r.trim().length > 0)
        .map((r) => r.trim())
    : [];

  return {
    destination: raw.destination.trim(),
    duration_days: durationDays,
    scheduleWarnings: Array.isArray(scheduleWarnings)
      ? scheduleWarnings.filter((m): m is string => typeof m === "string").slice(0, 5)
      : [],
    currency,
    ...(raw.budget_assessment !== undefined ? { budget_assessment: budget } : {}),
    days,
    estimated_total_cost: estimatedTotalCost,
    recommendations,
  };
}

const PROVIDER_STATUS_SET = new Set<ProviderStatus>([
  "SUCCESS",
  "PARTIAL_SUCCESS",
  "NO_RESULTS",
  "FAILED",
]);

function isValidProviderStatus(value: unknown): value is ProviderStatus {
  return typeof value === "string" && PROVIDER_STATUS_SET.has(value as ProviderStatus);
}

export function validateSafeHttpUrl(
  rawUrl: unknown,
): { href: string; hostname: string } | null {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (!parsed.hostname || parsed.username || parsed.password || parsed.href.length > 2083) return null;
    return {
      href: parsed.toString(),
      hostname: parsed.hostname.replace(/^www\./i, ""),
    };
  } catch {
    return null;
  }
}

export function cleanHotelResearchSnippet(
  raw: string | null | undefined,
  title?: string | null,
): string {
  if (!raw || typeof raw !== "string") return "";
  let text = raw
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/gi, "$1")
    .replace(/\[\.\.\.\]/g, " ")
    .replace(/(?:^|\s)#{1,6}\s+/g, " ")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/(?:^|\s)\*\s+/g, " · ")
    .replace(/[`*_~]+/g, "")
    .replace(/\bImage\s+\d+\s*:(?:\s*[^.\n#]{0,40}?\b(?:Banner|Logo|Hero|Thumbnail|Avatar)\b)?/gi, " ")
    .replace(/\b(?:Create account|Sign in|Log in|Skip to main content|SEARCH)\b/gi, " ")
    .replace(/\b(?:Check-in\s*[–-]?\s*Check-out(?:\s*date)?(?:\(\d+\s*nights?\))?)\b/gi, " ")
    .replace(/\b\d+\s+adults?\s+\d+\s+rooms?\b/gi, " ")
    .replace(/\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}\s+Mo\s+Tu[\s\S]*$/i, " ")
    .replace(/\s*·\s*·\s*/g, " · ")
    .replace(/^\s*·\s*/, "")
    .replace(/\s+/g, " ")
    .trim();

  if (title) {
    const cleanTitle = title.split("|")[0].replace(/\s+/g, " ").trim();
    if (
      cleanTitle.length >= 8 &&
      text.toLowerCase().startsWith(cleanTitle.toLowerCase())
    ) {
      text = text.slice(cleanTitle.length).replace(/^[\s·:–-]+/, "").trim();
    }
  }

  if (text.length > 140) {
    const sliced = text.slice(0, 138);
    const lastBreak = Math.max(
      sliced.lastIndexOf(". "),
      sliced.lastIndexOf(" · "),
      sliced.lastIndexOf(" "),
    );
    text = (lastBreak > 70 ? sliced.slice(0, lastBreak) : sliced)
      .replace(/[.,;:\s·-]+$/, "")
      .concat("…");
  }

  return text;
}

export function sanitizeProviderErrorMessage(
  err: Pick<ProviderError, "code" | "message">,
  serviceLabel: "flight" | "hotel",
): string {
  const raw = typeof err.message === "string" ? err.message.trim() : "";
  const code = typeof err.code === "string" ? err.code.trim().toUpperCase() : "";

  const looksInternal =
    !raw ||
    raw.length > 240 ||
    /\r|\n/.test(raw) ||
    /(traceback|file\s+"|\/users\/|\/app\/|\/home\/|api[_-]?key|access[_-]?key|bearer\s+|authorization|secret|token=|exception:|errno|stack)/i.test(
      raw,
    );

  if (!looksInternal) {
    return raw;
  }

  if (code.includes("TIMEOUT")) {
    return serviceLabel === "flight"
      ? "The flight status service timed out. You can still review your itinerary and retry later."
      : "Hotel research timed out. Please retry or check again shortly.";
  }
  if (code.includes("RATE_LIMIT") || code.includes("429")) {
    return serviceLabel === "flight"
      ? "Flight status lookups are temporarily rate-limited. Please try again in a moment."
      : "Hotel research is temporarily rate-limited. Please try again in a moment.";
  }
  if (code.includes("AUTH") || code.includes("KEY")) {
    return serviceLabel === "flight"
      ? "Live flight status lookup is currently unavailable for this environment."
      : "Live hotel research is currently unavailable for this environment.";
  }

  return serviceLabel === "flight"
    ? "Live flight status lookup encountered an error. Other parts of your trip remain available."
    : "Hotel research encountered an error. Other parts of your trip remain available.";
}

function validateProviderErrors(rawErrors: unknown): ProviderError[] {
  if (!Array.isArray(rawErrors)) return [];
  const errors: ProviderError[] = [];
  for (const item of rawErrors) {
    if (!isRecord(item)) continue;
    const code = asNullableString(item.code) ?? "PROVIDER_ERROR";
    const message =
      asNullableString(item.message) ?? "Provider search encountered an error.";
    const source = asNullableString(item.source);
    errors.push({
      code,
      message,
      ...(source !== null ? { source } : {}),
    });
  }
  return errors;
}

function validateFlightEndpoint(raw: unknown): FlightEndpoint {
  const r = isRecord(raw) ? raw : {};
  return {
    airport: asNullableString(r.airport),
    iata: asNullableString(r.iata),
    terminal: asNullableString(r.terminal),
    gate: asNullableString(r.gate),
    scheduled_time: asNullableString(r.scheduled_time),
    delay_minutes: asNullableNumber(r.delay_minutes),
  };
}

export function validateFlightStatusRecord(raw: unknown): FlightStatus | null {
  if (!isRecord(raw)) return null;

  const hasDepKey = "departure" in raw && raw.departure !== undefined && raw.departure !== null;
  const hasArrKey = "arrival" in raw && raw.arrival !== undefined && raw.arrival !== null;
  if ((hasDepKey && !isRecord(raw.departure)) || (hasArrKey && !isRecord(raw.arrival))) {
    return null;
  }

  const depIsRecord = isRecord(raw.departure);
  const arrIsRecord = isRecord(raw.arrival);
  const airline = asNullableString(raw.airline);
  const flightNumber = asNullableString(raw.flight_number);
  const status = asNullableString(raw.status);

  if (!depIsRecord && !arrIsRecord && !airline && !flightNumber) {
    return null;
  }

  return {
    airline,
    flight_number: flightNumber,
    status,
    departure: validateFlightEndpoint(raw.departure),
    arrival: validateFlightEndpoint(raw.arrival),
  };
}

export function validateHotelResearchRecord(
  raw: unknown,
): HotelResearchResult | null {
  if (!isRecord(raw)) return null;
  const title = asNullableString(raw.title);
  if (!title) return null;

  const rawUrl = asNullableString(raw.url);
  const safeUrl = validateSafeHttpUrl(rawUrl);
  const description =
    typeof raw.description === "string" ? raw.description.trim() : "";

  return {
    title,
    url: safeUrl ? safeUrl.href : "",
    description,
    relevance_score: asNullableNumber(raw.relevance_score),
  };
}

export function normalizeProviderResult<T>(
  raw: unknown,
  validateItem: (item: unknown) => T | null,
  fallbackProvider: string,
): { structured: ProviderResult<T> | null; legacyText: string | null } {
  if (raw === null || raw === undefined) {
    return { structured: null, legacyText: null };
  }

  // Explicit backward-compatibility adapter for legacy string provider outputs
  if (typeof raw === "string") {
    return {
      structured: null,
      legacyText: raw.trim() ? raw : null,
    };
  }

  if (!isRecord(raw)) {
    return {
      structured: {
        provider: fallbackProvider,
        status: "FAILED",
        results: [],
        errors: [
          {
            code: "MALFORMED_PAYLOAD",
            message: "Provider response payload had an unexpected format.",
            source: fallbackProvider,
          },
        ],
      },
      legacyText: null,
    };
  }

  const provider = asNullableString(raw.provider) ?? fallbackProvider;
  const errors = validateProviderErrors(raw.errors);

  if (!isValidProviderStatus(raw.status)) {
    return {
      structured: {
        provider,
        status: "FAILED",
        results: [],
        errors:
          errors.length > 0
            ? errors
            : [
                {
                  code: "MALFORMED_PROVIDER_STATUS",
                  message: "Provider response returned an unrecognized status.",
                  source: provider,
                },
              ],
      },
      legacyText: null,
    };
  }

  const status: ProviderStatus = raw.status;

  if (status === "FAILED") {
    const partialValid = Array.isArray(raw.results)
      ? raw.results
          .map(validateItem)
          .filter((item): item is T => item !== null)
      : [];
    return {
      structured: {
        provider,
        status: "FAILED",
        results: partialValid,
        errors:
          errors.length > 0
            ? errors
            : [
                {
                  code: "PROVIDER_FAILED",
                  message: "Provider search could not be completed.",
                  source: provider,
                },
              ],
      },
      legacyText: null,
    };
  }

  if (!Array.isArray(raw.results)) {
    return {
      structured: {
        provider,
        status: "FAILED",
        results: [],
        errors:
          errors.length > 0
            ? errors
            : [
                {
                  code: "MALFORMED_RESULTS",
                  message: "Provider results list had an unexpected format.",
                  source: provider,
                },
              ],
      },
      legacyText: null,
    };
  }

  const validItems: T[] = [];
  let droppedCount = 0;
  for (const item of raw.results) {
    const validated = validateItem(item);
    if (validated !== null) {
      validItems.push(validated);
    } else {
      droppedCount += 1;
    }
  }

  if (droppedCount > 0 && validItems.length === 0 && raw.results.length > 0) {
    return {
      structured: {
        provider,
        status: "FAILED",
        results: [],
        errors:
          errors.length > 0
            ? errors
            : [
                {
                  code: "MALFORMED_RECORDS",
                  message: "Provider returned records in an unreadable format.",
                  source: provider,
                },
              ],
      },
      legacyText: null,
    };
  }

  if (droppedCount > 0 && validItems.length > 0) {
    const nextErrors =
      errors.length > 0
        ? errors
        : [
            {
              code: "PARTIAL_MALFORMED_RECORDS",
              message: `${droppedCount} malformed result record(s) could not be displayed.`,
              source: provider,
            },
          ];
    return {
      structured: {
        provider,
        status: "PARTIAL_SUCCESS",
        results: validItems,
        errors: nextErrors,
      },
      legacyText: null,
    };
  }

  return {
    structured: {
      provider,
      status,
      results: validItems,
      errors,
    },
    legacyText: null,
  };
}

export function normalizeFlightCapabilities(raw: unknown): FlightCapabilities {
  if (!isRecord(raw)) {
    return { ...DEFAULT_FLIGHT_CAPABILITIES };
  }

  return {
    live_fares: raw.live_fares === true,
    bookable_inventory: raw.bookable_inventory === true,
    requested_date_verified: raw.requested_date_verified === true,
    passenger_count_verified: raw.passenger_count_verified === true,
    cabin_class_verified: raw.cabin_class_verified === true,
    non_stop_verified: raw.non_stop_verified === true,
    budget_verified: raw.budget_verified === true,
  };
}

export function normalizeFlightProviderResult(
  raw: unknown,
  fallbackProvider = "aviationstack",
): { structured: FlightProviderResult | null; legacyText: string | null } {
  const base = normalizeProviderResult(
    raw,
    validateFlightStatusRecord,
    fallbackProvider,
  );

  if (base.structured === null) {
    return { structured: null, legacyText: base.legacyText };
  }

  if (!isRecord(raw)) {
    return {
      structured: {
        ...base.structured,
        data_type: "FLIGHT_STATUS",
        capabilities: { ...DEFAULT_FLIGHT_CAPABILITIES },
      },
      legacyText: null,
    };
  }

  const hasExplicitDataType =
    "data_type" in raw && raw.data_type !== undefined && raw.data_type !== null;

  if (hasExplicitDataType && raw.data_type !== "FLIGHT_STATUS") {
    return {
      structured: {
        provider: base.structured.provider,
        status: "FAILED",
        data_type: "FLIGHT_STATUS",
        capabilities: { ...DEFAULT_FLIGHT_CAPABILITIES },
        results: [],
        errors:
          base.structured.errors.length > 0
            ? base.structured.errors
            : [
                {
                  code: "UNSUPPORTED_DATA_TYPE",
                  message:
                    "The flight provider returned an unsupported record type and could not be displayed.",
                  source: base.structured.provider,
                },
              ],
      },
      legacyText: null,
    };
  }

  return {
    structured: {
      ...base.structured,
      data_type: "FLIGHT_STATUS",
      capabilities: normalizeFlightCapabilities(raw.capabilities),
    },
    legacyText: null,
  };
}

export function validateTravelApiResponse(
  raw: unknown,
): TravelApiResponse | null {
  if (!isRecord(raw)) return null;

  const success = typeof raw.success === "boolean" ? raw.success : true;
  if (success === false) {
    return {
      success: false,
      thread_id: typeof raw.thread_id === "string" ? raw.thread_id : "",
      answer: typeof raw.answer === "string" ? raw.answer : "",
      travel_intent: validateTravelIntent(raw.travel_intent),
      clarification_required: false,
      missing_fields: [],
      flight_results: null,
      hotel_results: null,
      legacy_flight_results_text: null,
      legacy_hotel_results_text: null,
      itinerary: null,
      llm_calls: typeof raw.llm_calls === "number" ? raw.llm_calls : 0,
    };
  }

  if (typeof raw.thread_id !== "string" || !raw.thread_id.trim()) {
    return null;
  }
  if (typeof raw.answer !== "string") {
    return null;
  }

  const missingFields = Array.isArray(raw.missing_fields)
    ? raw.missing_fields
        .filter((f): f is string => typeof f === "string" && f.trim().length > 0)
        .map((f) => f.trim())
    : [];

  const normalizedFlights = normalizeFlightProviderResult(
    raw.flight_results,
    "aviationstack",
  );
  const normalizedHotels = normalizeProviderResult(
    raw.hotel_results,
    validateHotelResearchRecord,
    "tavily",
  );

  return {
    success: true,
    thread_id: raw.thread_id.trim(),
    answer: raw.answer,
    travel_intent: validateTravelIntent(raw.travel_intent),
    clarification_required: Boolean(raw.clarification_required),
    missing_fields: missingFields,
    flight_results: normalizedFlights.structured,
    hotel_results: normalizedHotels.structured,
    legacy_flight_results_text: normalizedFlights.legacyText,
    legacy_hotel_results_text: normalizedHotels.legacyText,
    itinerary: validateItinerary(raw.itinerary),
    llm_calls:
      typeof raw.llm_calls === "number" && Number.isFinite(raw.llm_calls)
        ? raw.llm_calls
        : 0,
  };
}

export function parseBackendErrorMessage(
  status: number,
  rawBody: unknown,
  fallbackText?: string,
): string {
  if (isRecord(rawBody)) {
    if (typeof rawBody.error === "string" && rawBody.error.trim()) {
      return rawBody.error.trim();
    }
    if (typeof rawBody.message === "string" && rawBody.message.trim()) {
      return rawBody.message.trim();
    }
    if (typeof rawBody.detail === "string" && rawBody.detail.trim()) {
      return rawBody.detail.trim();
    }
    if (Array.isArray(rawBody.detail)) {
      const messages = rawBody.detail
        .map((item) => {
          if (isRecord(item) && typeof item.msg === "string") {
            const loc = Array.isArray(item.loc)
              ? item.loc
                  .filter((p) => p !== "body")
                  .map(String)
                  .join(".")
              : "";
            return loc ? `${loc}: ${item.msg}` : item.msg;
          }
          return null;
        })
        .filter((m): m is string => Boolean(m));
      if (messages.length > 0) {
        return messages.join("; ");
      }
    }
  }

  if (fallbackText) {
    const clean = fallbackText.trim();
    const looksLikeHtmlJsonOrTrace =
      /^\s*<!doctype|^\s*<html|^\s*[{[]|traceback \(most recent call last\)|syntaxerror|unexpected token/i.test(
        clean,
      );
    if (!looksLikeHtmlJsonOrTrace && clean.length > 0 && clean.length < 240) {
      return clean;
    }
  }

  const statusMessages: Record<number, string> = {
    400: "Please check your travel request and try again.",
    401: "Your session has expired. Please sign in again.",
    403: "You do not have permission to perform this action.",
    422: "Some travel details could not be validated. Please check your inputs.",
    429: "Too many requests right now. Please wait a moment and try again.",
    500: "The travel planning service encountered an internal error. Please try again.",
    502: "The travel planning service is temporarily unreachable. Please try again.",
    503: "The travel planning service is temporarily unavailable. Please try again.",
    504: "The travel planning service timed out. Please try again.",
  };

  return (
    statusMessages[status] ??
    "Unable to complete your travel request right now. Please try again."
  );
}

function inferArtwork(destination: string): ArtworkVariant {
  const lower = destination.toLowerCase();
  if (/goa|bali|amalfi|phuket|maldives|island|beach|coast|miami/.test(lower)) {
    return "beach";
  }
  if (/leh|ladakh|manali|shimla|swiss|alps|mountain|pokhara|zermatt/.test(lower)) {
    return "mountain";
  }
  if (/delhi|udaipur|jaipur|agra|rome|paris|london|istanbul|cairo/.test(lower)) {
    return "palace";
  }
  return "temple";
}

function inferStopCategory(name: string, loc: string): string {
  const s = `${name} ${loc}`.toLowerCase();
  if (/airport|transfer|metro|cab|train|flight|check-?out|departure/.test(s)) {
    return "Transit";
  }
  if (/check-?in|rest|hotel/.test(s) && !/dinner|breakfast|lunch/.test(s)) {
    return "Stay";
  }
  if (
    /breakfast|lunch|dinner|food|dhaba|cafe|café|restaurant|eat|street-food|sushi|ramen|izakaya/.test(
      s,
    )
  ) {
    return "Dining";
  }
  if (/shop|market|bazaar|haat|souvenir|mall/.test(s)) return "Shopping";
  if (/fort|temple|shrine|mosque|masjid|tomb|museum|palace|heritage|cultural|minar/.test(s)) {
    return "Culture";
  }
  return "Sightseeing";
}

function buildSquadFromIntent(
  intent: TravelIntent | null,
  existingSquad?: SquadMember[],
): {
  squad: SquadMember[];
  mode: Trip["travelerMode"];
} {
  const adults = intent?.adults ?? 1;
  const children = intent?.children ?? 0;
  const infants = intent?.infants ?? 0;
  const total = adults + children + infants;

  let mode: Trip["travelerMode"] = "Solo";
  if (children > 0 || infants > 0) mode = "Family";
  else if (adults === 2) mode = "Couple";
  else if (adults > 2) mode = "Group";

  if (existingSquad && existingSquad.length > 0) {
    return { squad: existingSquad, mode };
  }

  const colors = ["#EA6542", "#194B3A", "#C97D24", "#2B5876", "#6D4C7D"];
  const squad: SquadMember[] = [
    { id: "m1", name: "You", initials: "YO", color: colors[0], role: "Organizer" },
  ];
  for (let i = 2; i <= Math.min(total, 8); i++) {
    squad.push({
      id: `m${i}`,
      name: `Traveler ${i}`,
      initials: `T${i}`,
      color: colors[(i - 1) % colors.length],
      role: "Traveler",
    });
  }
  return { squad, mode };
}

function formatDateRangeFromIntent(
  intent: TravelIntent | null,
  durationDays: number,
): string {
  const dep = formatDateOnly(intent?.departure_date);
  const ret = formatDateOnly(intent?.return_date);
  if (dep && ret) return `${dep} – ${ret}`;
  if (dep) return `Depart ${dep} · ${durationDays} Days`;
  return `${durationDays} Days`;
}

export function hydrateTripFromBackend(
  data: TravelApiResponse,
  existingTrip?: Trip | null,
): Trip {
  const it = data.itinerary;
  if (!it) {
    throw new Error("Cannot hydrate a trip without a valid itinerary.");
  }

  const intent = data.travel_intent;
  const destinationLabel = it.destination;
  const shortDestination =
    destinationLabel.split(",")[0].trim() || destinationLabel;

  const days: DayPlan[] = it.days.map((d, dIdx) => ({
    day: d.day,
    date: d.date,
    title: d.title.replace(/^Day\s*\d+\s*[:–—-]\s*/i, ""),
    stops: d.activities.map((a, aIdx) => {
      const total = Math.max(1, d.activities.length);
      const t = total === 1 ? 0.5 : aIdx / (total - 1);
      const x = Math.round(20 + t * 60 + Math.sin(aIdx * 1.9 + dIdx) * 8);
      const y = Math.round(
        22 +
          (aIdx % 2 === 0 ? 0.25 : 0.72) * 52 +
          Math.cos(aIdx + dIdx) * 6,
      );
      const rawLat = a.lat !== null && a.lat !== undefined ? Number(a.lat) : NaN;
      const rawLng = a.lng !== null && a.lng !== undefined ? Number(a.lng) : NaN;
      const hasBackendCoords = Number.isFinite(rawLat) && Number.isFinite(rawLng);
      return {
        id: `api-${data.thread_id}-d${d.day}-s${aIdx}`,
        time: a.time || "TBD",
        category: inferStopCategory(a.name, a.location),
        title: a.name,
        neighborhood: a.location || shortDestination,
        tip: a.location
          ? `Location: ${a.location}`
          : "Included in backend itinerary",
        costInr: parseDecimalValue(
          a.group_cost ?? (a.cost_scope === "PER_PERSON" ? null : a.estimated_cost),
        ),
        perPersonCost:
          a.cost_scope === "PER_PERSON" ? parseDecimalValue(a.estimated_cost) : null,
        overnight: a.overnight,
        sourceIds: a.source_ids,
        routeToNext: a.route_to_next,
        hoursApplicable: a.hoursApplicable,
        durationStatus: a.duration_status,
        durationWarning: a.duration_warning,
        booked: false,
        x: Math.max(14, Math.min(86, x)),
        y: Math.max(16, Math.min(84, y)),
        durationMinutes: a.duration_minutes,
        hoursChecked: a.hours_checked,
        transferChecked: a.transfer_checked,
        travelMinutesToNext:
          a.overnight || aIdx < d.activities.length - 1 ? a.transfer_minutes : undefined,
        ...(hasBackendCoords ? { lat: rawLat, lng: rawLng } : {}),
        ...(typeof a.resolved_name === "string" && a.resolved_name.trim()
          ? { resolvedName: a.resolved_name.trim() }
          : {}),
        ...(a.is_hotel_anchor ? { isHotelAnchor: true } : {}),
      };
    }),
  }));

  const { squad, mode } = buildSquadFromIntent(intent, existingTrip?.squad);

  const estimatedTotal =
    typeof it.estimated_total_cost === "number"
      ? it.estimated_total_cost
      : parseDecimalValue(it.estimated_total_cost);

  const vibes: string[] = [];
  if (intent?.travel_style) {
    vibes.push(intent.travel_style);
  }
  if (intent?.cabin_class) {
    vibes.push(intent.cabin_class.replace(/_/g, " "));
  }
  if (intent?.non_stop) {
    vibes.push("Non-stop");
  }

  const base: Trip = {
    id: existingTrip?.id ?? `trip-${data.thread_id}`,
    destination: shortDestination,
    locationLabel: destinationLabel,
    scheduleWarnings: it.scheduleWarnings,
    title: `${it.duration_days}-Day ${shortDestination} Trip`,
    dateRange: formatDateRangeFromIntent(intent, it.duration_days),
    status: existingTrip?.status ?? "upcoming",
    artwork: inferArtwork(destinationLabel),
    depCityCode: intent?.origin ?? "",
    arrCityCode: "",
    travelerMode: mode,
    vibes,
    days,
    selectedFlightId: "",
    flightOptions: [],
    selectedStayId: "",
    stayOptions: [],
    squad,
    consensus: existingTrip?.consensus ?? [],
    polls: existingTrip?.polls ?? [],
    expenses: existingTrip?.expenses ?? [],
    settledKeys: existingTrip?.settledKeys ?? [],
    saved: existingTrip?.saved ?? true,
    isSample: false,
    apiSource: "Live Backend",
    llmCalls: data.llm_calls,
    threadId: data.thread_id,
    travelIntent: intent,
    rawAnswer: data.answer,
    flightResults: data.flight_results,
    hotelResults: data.hotel_results,
    legacyFlightResultsText: data.legacy_flight_results_text ?? null,
    legacyHotelResultsText: data.legacy_hotel_results_text ?? null,
    itineraryCurrency: it.currency ?? intent?.currency ?? "INR",
    budgetAssessment: it.budget_assessment,
    apiEstimatedTotal: estimatedTotal,
    recommendations: (it.recommendations ?? []).map((text, idx) => ({
      id: `rec-${idx}`,
      text,
      done: false,
    })),
  };

  return attachCoordsToTrip(base);
}

/**
 * Hydrates a partial Trip Studio workspace when the backend returns travel_intent,
 * flights, or hotels without a finalized day-by-day itinerary (itinerary === null),
 * so Trip Studio reflects the active conversation's destination instead of a stale trip.
 */
export function hydratePartialTripFromBackend(
  data: TravelApiResponse,
  existingTrip?: Trip | null,
): Trip {
  const intent = data.travel_intent;
  const destinationLabel =
    intent?.destination?.trim() ||
    existingTrip?.locationLabel ||
    "Planned Trip";
  const shortDestination =
    destinationLabel.split(",")[0].trim() || destinationLabel;

  const computedRange = computeNightsAndDays(
    intent?.departure_date,
    intent?.return_date,
  );
  const plannedDays = computedRange?.days ?? (existingTrip?.days.length || 1);

  const { squad, mode } = buildSquadFromIntent(intent, existingTrip?.squad);

  const vibes: string[] = [];
  if (intent?.travel_style) {
    vibes.push(intent.travel_style);
  }
  if (intent?.cabin_class) {
    vibes.push(intent.cabin_class.replace(/_/g, " "));
  }
  if (intent?.non_stop) {
    vibes.push("Non-stop");
  }

  const preserveExistingDays =
    Boolean(existingTrip) &&
    existingTrip?.threadId === data.thread_id &&
    (existingTrip?.days.length ?? 0) > 0;

  return {
    id: existingTrip?.id ?? `trip-${data.thread_id}`,
    destination: shortDestination,
    locationLabel: destinationLabel,
    title:
      computedRange?.days && computedRange.days > 0
        ? `${computedRange.days}-Day ${shortDestination} Trip`
        : `${shortDestination} Trip Plan`,
    dateRange: formatDateRangeFromIntent(intent, plannedDays),
    status: existingTrip?.status ?? "upcoming",
    artwork: inferArtwork(destinationLabel),
    depCityCode: intent?.origin ?? "",
    arrCityCode: "",
    travelerMode: mode,
    vibes,
    days: preserveExistingDays && existingTrip ? existingTrip.days : [],
    selectedFlightId: "",
    flightOptions: [],
    selectedStayId: "",
    stayOptions: [],
    squad,
    consensus: existingTrip?.consensus ?? [],
    polls: existingTrip?.polls ?? [],
    expenses: existingTrip?.expenses ?? [],
    settledKeys: existingTrip?.settledKeys ?? [],
    saved: existingTrip?.saved ?? false,
    isSample: false,
    apiSource: "Partial Backend",
    llmCalls: data.llm_calls,
    threadId: data.thread_id,
    travelIntent: intent,
    rawAnswer: data.answer,
    flightResults: data.flight_results,
    hotelResults: data.hotel_results,
    legacyFlightResultsText: data.legacy_flight_results_text ?? null,
    legacyHotelResultsText: data.legacy_hotel_results_text ?? null,
    itineraryCurrency: intent?.currency ?? "INR",
    apiEstimatedTotal: null,
    recommendations: [],
  };
}

export function classifyTravelResponse(
  raw: unknown,
  httpStatus: number,
  fallbackText?: string,
  existingTrip?: Trip | null,
): TravelResult {
  if (httpStatus < 200 || httpStatus >= 300) {
    return {
      kind: "error",
      message: parseBackendErrorMessage(httpStatus, raw, fallbackText),
      statusCode: httpStatus,
    };
  }

  const validated = validateTravelApiResponse(raw);
  if (!validated) {
    return {
      kind: "error",
      message:
        "The travel planner returned an unexpected response format. Please try again.",
      statusCode: httpStatus,
    };
  }

  if (validated.success === false) {
    return {
      kind: "error",
      message: parseBackendErrorMessage(httpStatus, raw, fallbackText),
      statusCode: httpStatus,
    };
  }

  if (validated.clarification_required) {
    return {
      kind: "clarification",
      data: validated,
    };
  }

  if (validated.itinerary && validated.itinerary.days.length > 0) {
    const trip = hydrateTripFromBackend(validated, existingTrip);
    return {
      kind: "completed",
      data: validated,
      trip,
    };
  }

  return {
    kind: "incomplete",
    data: validated,
  };
}

function formatTimezoneOffsetLabel(offsetRaw?: string): string | null {
  if (!offsetRaw) return null;
  const upper = offsetRaw.trim().toUpperCase();
  if (!upper) return null;
  if (upper === "Z" || upper === "+00:00" || upper === "-00:00" || upper === "+0000" || upper === "-0000") {
    return "UTC";
  }
  const m = /^([+-])(\d{2}):?(\d{2})$/.exec(upper);
  if (!m) return upper;
  return `UTC${m[1]}${m[2]}:${m[3]}`;
}

export function formatFlightTimestamp(raw: string | null | undefined): {
  dateLabel: string;
  timeLabel: string;
  timezoneLabel: string | null;
} {
  if (!raw || typeof raw !== "string" || !raw.trim()) {
    return { dateLabel: "", timeLabel: "TBD", timezoneLabel: null };
  }
  const trimmed = raw.trim();
  const m =
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?)?(Z|[+-]\d{2}:?\d{2})?$/i.exec(
      trimmed,
    );
  if (!m) {
    return { dateLabel: "", timeLabel: trimmed, timezoneLabel: null };
  }
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const monthIdx = Number(m[2]) - 1;
  const day = Number(m[3]);
  const monthLabel = months[monthIdx] ?? m[2];
  const timeLabel = m[4] && m[5] ? `${m[4]}:${m[5]}` : "TBD";
  const timezoneLabel = formatTimezoneOffsetLabel(m[6]);
  return {
    dateLabel: `${day} ${monthLabel}`,
    timeLabel,
    timezoneLabel,
  };
}
