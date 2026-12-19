import type {
  ArtworkVariant,
  CabinClass,
  DayPlan,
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
import { formatDateOnly, parseDecimalValue } from "./travelIntent";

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
    total_budget: asNullableDecimal(raw.total_budget),
    currency: asNullableString(raw.currency),
    cabin_class: normalizeCabinClass(raw.cabin_class),
    travel_style: normalizeTravelStyle(raw.travel_style),
    non_stop: typeof raw.non_stop === "boolean" ? raw.non_stop : null,
    flight_budget: asNullableDecimal(raw.flight_budget),
    hotel_budget: asNullableDecimal(raw.hotel_budget),
  };
}

function validateActivity(raw: unknown): TravelApiActivity | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.name !== "string" || !raw.name.trim()) return null;
  const estCost =
    raw.estimated_cost === null || raw.estimated_cost === undefined
      ? null
      : parseDecimalValue(
          typeof raw.estimated_cost === "number" ||
            typeof raw.estimated_cost === "string"
            ? raw.estimated_cost
            : null,
        );
  return {
    time: typeof raw.time === "string" ? raw.time : "",
    name: raw.name.trim(),
    location: typeof raw.location === "string" ? raw.location.trim() : "",
    estimated_cost: estCost,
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
    title:
      typeof raw.title === "string" && raw.title.trim()
        ? raw.title.trim()
        : `Day ${dayNum}`,
    activities,
  };
}

export function validateItinerary(raw: unknown): TravelApiItinerary | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.destination !== "string" || !raw.destination.trim()) {
    return null;
  }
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

  const estimatedTotalCost =
    raw.estimated_total_cost === null || raw.estimated_total_cost === undefined
      ? null
      : parseDecimalValue(
          typeof raw.estimated_total_cost === "number" ||
            typeof raw.estimated_total_cost === "string"
            ? raw.estimated_total_cost
            : null,
        );

  const recommendations = Array.isArray(raw.recommendations)
    ? raw.recommendations
        .filter((r): r is string => typeof r === "string" && r.trim().length > 0)
        .map((r) => r.trim())
    : [];

  return {
    destination: raw.destination.trim(),
    duration_days: durationDays,
    currency:
      typeof raw.currency === "string" && raw.currency.trim()
        ? raw.currency.trim().toUpperCase()
        : "INR",
    days,
    estimated_total_cost: estimatedTotalCost,
    recommendations,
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
      flight_results: "",
      hotel_results: "",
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

  return {
    success: true,
    thread_id: raw.thread_id.trim(),
    answer: raw.answer,
    travel_intent: validateTravelIntent(raw.travel_intent),
    clarification_required: Boolean(raw.clarification_required),
    missing_fields: missingFields,
    flight_results:
      typeof raw.flight_results === "string" ? raw.flight_results : "",
    hotel_results:
      typeof raw.hotel_results === "string" ? raw.hotel_results : "",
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
      return {
        id: `api-${data.thread_id}-d${d.day}-s${aIdx}`,
        time: a.time || "TBD",
        category: inferStopCategory(a.name, a.location),
        title: a.name,
        neighborhood: a.location || shortDestination,
        tip: a.location
          ? `Location: ${a.location}`
          : "Included in backend itinerary",
        costInr:
          typeof a.estimated_cost === "number"
            ? a.estimated_cost
            : parseDecimalValue(a.estimated_cost),
        booked: false,
        x: Math.max(14, Math.min(86, x)),
        y: Math.max(16, Math.min(84, y)),
        travelMinutesToNext:
          aIdx < d.activities.length - 1 ? 15 : undefined,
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

  return {
    id: existingTrip?.id ?? `trip-${data.thread_id}`,
    destination: shortDestination,
    locationLabel: destinationLabel,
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
    flightResultsText: data.flight_results,
    hotelResultsText: data.hotel_results,
    itineraryCurrency: it.currency ?? intent?.currency ?? "INR",
    apiEstimatedTotal: estimatedTotal,
    recommendations: (it.recommendations ?? []).map((text, idx) => ({
      id: `rec-${idx}`,
      text,
      done: false,
    })),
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

export interface ParsedFlightLeg {
  airport: string;
  iata: string;
  terminal: string;
  gate: string;
  scheduled: string;
  delay: string;
}

export interface ParsedFlightStatus {
  airline: string;
  flightNumber: string;
  status: string;
  departure: ParsedFlightLeg;
  arrival: ParsedFlightLeg;
}

export interface ParsedFlightResults {
  heading: string | null;
  flights: ParsedFlightStatus[];
}

export interface ParsedHotelResult {
  index: number;
  title: string;
  url: string | null;
  snippet: string;
}

export function formatFlightTimestamp(raw: string): {
  dateLabel: string;
  timeLabel: string;
} {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})/.exec(raw.trim());
  if (!m) {
    return { dateLabel: "", timeLabel: raw || "TBD" };
  }
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const monthIdx = Number(m[2]) - 1;
  const day = Number(m[3]);
  const monthLabel = months[monthIdx] ?? m[2];
  return {
    dateLabel: `${day} ${monthLabel}`,
    timeLabel: m[4],
  };
}

export function parseFlightStatusResults(text: string): ParsedFlightResults {
  if (!text || !text.trim()) {
    return { heading: null, flights: [] };
  }

  const blocks = text
    .split(/\n\s*---+\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  let heading: string | null = null;
  const flights: ParsedFlightStatus[] = [];

  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length > 0 && /^Live flights\b/i.test(lines[0])) {
      heading = lines[0];
    }

    const airlineLine = lines.find((l) => /^Airline:/i.test(l));
    if (!airlineLine) continue;

    const getVal = (prefix: RegExp, scopeLines: string[], fallback = "N/A") => {
      const hit = scopeLines.find((l) => prefix.test(l));
      return hit ? hit.replace(prefix, "").trim() || fallback : fallback;
    };

    const depIdx = lines.findIndex((l) => /^Departure:/i.test(l));
    const arrIdx = lines.findIndex((l) => /^Arrival:/i.test(l));

    const depLines =
      depIdx >= 0
        ? lines.slice(depIdx + 1, arrIdx > depIdx ? arrIdx : undefined)
        : [];
    const arrLines = arrIdx >= 0 ? lines.slice(arrIdx + 1) : [];

    flights.push({
      airline: airlineLine.replace(/^Airline:/i, "").trim() || "Unknown airline",
      flightNumber: getVal(/^Flight:/i, lines, "Unknown"),
      status: getVal(/^Status:/i, lines, "Unknown"),
      departure: {
        airport: getVal(/^-\s*Airport:/i, depLines, "Unknown airport"),
        iata: getVal(/^-\s*IATA:/i, depLines, "---"),
        terminal: getVal(/^-\s*Terminal:/i, depLines, "N/A"),
        gate: getVal(/^-\s*Gate:/i, depLines, "N/A"),
        scheduled: getVal(/^-\s*Scheduled:/i, depLines, "Unknown"),
        delay: getVal(/^-\s*Delay:/i, depLines, "N/A"),
      },
      arrival: {
        airport: getVal(/^-\s*Airport:/i, arrLines, "Unknown airport"),
        iata: getVal(/^-\s*IATA:/i, arrLines, "---"),
        terminal: getVal(/^-\s*Terminal:/i, arrLines, "N/A"),
        gate: getVal(/^-\s*Gate:/i, arrLines, "N/A"),
        scheduled: getVal(/^-\s*Scheduled:/i, arrLines, "Unknown"),
        delay: getVal(/^-\s*Delay:/i, arrLines, "N/A"),
      },
    });
  }

  return { heading, flights };
}

export function parseHotelSearchResults(text: string): ParsedHotelResult[] {
  if (!text || !text.trim()) return [];
  const blocks = text
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const results: ParsedHotelResult[] = [];
  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;

    const headerMatch = /^(\d+)\.\s*\*\*(.+?)\*\*/.exec(lines[0]);
    if (!headerMatch) continue;

    const index = Number(headerMatch[1]);
    const title = headerMatch[2].trim();
    const urlLine = lines.find((l) => /^https?:\/\//i.test(l)) ?? null;
    const snippetLines = lines.filter(
      (l, idx) => idx > 0 && l !== urlLine,
    );

    results.push({
      index,
      title,
      url: urlLine,
      snippet: snippetLines.join(" "),
    });
  }

  return results;
}
