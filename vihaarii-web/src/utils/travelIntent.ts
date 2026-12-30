import type {
  CabinClass,
  TravelIntent,
  TravelStyle,
  TripType,
} from "../components/studio/types";

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function parseDecimalValue(
  value: number | string | null | undefined,
): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed.replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatCurrencyAmount(
  value: number | string | null | undefined,
  currencyCode?: string | null,
): string | null {
  const num = parseDecimalValue(value);
  if (num === null) return null;

  const code = (currencyCode ?? "INR").trim().toUpperCase() || "INR";
  const locale = code === "INR" ? "en-IN" : "en-US";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code,
      maximumFractionDigits: Number.isInteger(num) ? 0 : 2,
    }).format(num);
  } catch {
    return `${code} ${num.toLocaleString(locale)}`;
  }
}

export function parseIsoDateParts(
  isoDate: string | null | undefined,
): { year: number; month: number; day: number } | null {
  if (!isoDate) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function formatDateOnly(
  isoDate: string | null | undefined,
): string | null {
  const parts = parseIsoDateParts(isoDate);
  if (!parts) return null;
  return `${parts.day} ${MONTH_SHORT[parts.month - 1]} ${parts.year}`;
}

export function computeNightsAndDays(
  departureDate: string | null | undefined,
  returnDate: string | null | undefined,
): { nights: number; days: number } | null {
  const dep = parseIsoDateParts(departureDate);
  const ret = parseIsoDateParts(returnDate);
  if (!dep || !ret) return null;

  const depUtc = Date.UTC(dep.year, dep.month - 1, dep.day);
  const retUtc = Date.UTC(ret.year, ret.month - 1, ret.day);
  const diffDays = Math.round((retUtc - depUtc) / 86_400_000);
  if (diffDays < 0) return null;
  return {
    nights: diffDays,
    days: diffDays + 1,
  };
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const subscribeNoop = () => () => {};
export const getEmptyDateSnapshot = () => "";

export function formatTravelerCounts(intent: TravelIntent): string | null {
  const parts: string[] = [];
  if (typeof intent.adults === "number" && intent.adults > 0) {
    parts.push(`${intent.adults} ${intent.adults === 1 ? "adult" : "adults"}`);
  }
  if (typeof intent.children === "number" && intent.children > 0) {
    parts.push(
      `${intent.children} ${intent.children === 1 ? "child" : "children"}`,
    );
  }
  if (typeof intent.infants === "number" && intent.infants > 0) {
    parts.push(
      `${intent.infants} ${intent.infants === 1 ? "infant" : "infants"}`,
    );
  }
  return parts.length > 0 ? parts.join(", ") : null;
}

export function computeRemainingBudget(
  intent: TravelIntent | null | undefined,
  estimatedTotalCost: number | string | null | undefined,
  itineraryCurrency?: string | null,
): {
  requested: number;
  estimated: number;
  remaining: number;
  currency: string;
} | null {
  if (!intent) return null;
  const budget = parseDecimalValue(intent.total_budget);
  if (budget === null) return null;
  const perPerson = intent.total_budget_scope === "PER_PERSON";
  if (perPerson && !intent.adults) return null;
  const travelers = (intent.adults ?? 0) + (intent.children ?? 0) + (intent.infants ?? 0);
  const requested = perPerson ? budget * travelers : budget;
  const estimated = parseDecimalValue(estimatedTotalCost);
  if (!Number.isFinite(requested) || estimated === null) return null;

  const intentCurr = intent.currency?.trim().toUpperCase();
  const itinCurr = itineraryCurrency?.trim().toUpperCase();
  if (!intentCurr || !itinCurr || intentCurr !== itinCurr) {
    return null;
  }

  return {
    requested,
    estimated,
    remaining: requested - estimated,
    currency: intentCurr,
  };
}

export function formatMissingFieldLabel(field: string): string {
  const labels: Record<string, string> = {
    origin: "Departure city",
    destination: "Destination",
    departure_date: "Departure date",
    return_date: "Return date",
    trip_type: "Trip type",
    adults: "Adults",
    children: "Children",
    infants: "Infants",
    total_budget: "Total budget",
    currency: "Budget currency",
    cabin_class: "Cabin class",
    travel_style: "Travel style",
    origin_airport: "Departure airport",
    destination_airport: "Destination airport",
    invalid_departure_date: "Valid future departure date",
    invalid_return_date: "Valid return date",
    conflicting_trip_type: "Trip type confirmation",
  };
  return labels[field] ?? field.replace(/_/g, " ");
}

export interface ClarificationFormValues {
  origin?: string;
  destination?: string;
  departure_date?: string;
  return_date?: string;
  trip_type?: TripType | "";
  adults?: string;
  children?: string;
  infants?: string;
  total_budget?: string;
  currency?: string;
  cabin_class?: CabinClass | "";
  travel_style?: TravelStyle | "";
  origin_airport?: string;
  destination_airport?: string;
  invalid_departure_date?: string;
  invalid_return_date?: string;
  conflicting_trip_type?: TripType | "";
  free_text?: string;
}

export function buildClarificationMessage(
  values: ClarificationFormValues,
  missingFields: string[],
): string {
  const sentences: string[] = [];

  const origin = values.origin?.trim();
  if (missingFields.includes("origin") && origin) {
    sentences.push(`Departure city is ${origin}.`);
  }

  const destination = values.destination?.trim();
  if (missingFields.includes("destination") && destination) {
    sentences.push(`Destination is ${destination}.`);
  }

  const tripType =
    values.conflicting_trip_type || values.trip_type;
  if (
    (missingFields.includes("trip_type") ||
      missingFields.includes("conflicting_trip_type")) &&
    tripType
  ) {
    sentences.push(
      tripType === "ROUND_TRIP"
        ? "This is a round trip."
        : "This is a one-way trip.",
    );
  }

  const depDate =
    values.invalid_departure_date?.trim() || values.departure_date?.trim();
  if (
    (missingFields.includes("departure_date") ||
      missingFields.includes("invalid_departure_date")) &&
    depDate
  ) {
    sentences.push(`Departure date is ${depDate}.`);
  }

  const retDate =
    values.invalid_return_date?.trim() || values.return_date?.trim();
  if (
    (missingFields.includes("return_date") ||
      missingFields.includes("invalid_return_date")) &&
    retDate
  ) {
    sentences.push(`Return date is ${retDate}.`);
  }

  if (missingFields.includes("adults") && values.adults) {
    const count = Number(values.adults);
    if (Number.isInteger(count) && count >= 1) {
      sentences.push(
        `There ${count === 1 ? "is" : "are"} ${count} ${count === 1 ? "adult" : "adults"}.`,
      );
    }
  }

  if (missingFields.includes("children") && values.children !== undefined && values.children !== "") {
    const count = Number(values.children);
    if (Number.isInteger(count) && count >= 0) {
      sentences.push(
        `There ${count === 1 ? "is" : "are"} ${count} ${count === 1 ? "child" : "children"}.`,
      );
    }
  }

  if (missingFields.includes("infants") && values.infants !== undefined && values.infants !== "") {
    const count = Number(values.infants);
    if (Number.isInteger(count) && count >= 0) {
      sentences.push(
        `There ${count === 1 ? "is" : "are"} ${count} ${count === 1 ? "infant" : "infants"}.`,
      );
    }
  }

  const budgetVal = values.total_budget?.trim();
  const currVal = values.currency?.trim().toUpperCase();
  if (missingFields.includes("total_budget") && budgetVal) {
    sentences.push(
      currVal
        ? `The total trip budget is ${currVal} ${budgetVal}.`
        : `The total trip budget is ${budgetVal}.`,
    );
  } else if (missingFields.includes("currency") && currVal) {
    sentences.push(`The budget currency is ${currVal}.`);
  }

  if (missingFields.includes("cabin_class") && values.cabin_class) {
    sentences.push(`Cabin class preference is ${values.cabin_class}.`);
  }

  if (missingFields.includes("travel_style") && values.travel_style) {
    sentences.push(`Travel style preference is ${values.travel_style}.`);
  }

  const origAirport = values.origin_airport?.trim().toUpperCase();
  if (missingFields.includes("origin_airport") && origAirport) {
    sentences.push(`Preferred departure airport is ${origAirport}.`);
  }

  const destAirport = values.destination_airport?.trim().toUpperCase();
  if (missingFields.includes("destination_airport") && destAirport) {
    sentences.push(`Preferred destination airport is ${destAirport}.`);
  }

  const extraText = values.free_text?.trim();
  if (extraText) {
    sentences.push(extraText);
  }

  return sentences.join(" ").trim();
}

export function contextualizeShortReply(
  rawInput: string,
  missingFields: string[],
): { visibleMessage: string; submittedMessage: string } {
  const trimmed = rawInput.trim();
  if (!trimmed || missingFields.length !== 1) {
    return { visibleMessage: trimmed, submittedMessage: trimmed };
  }

  const pending = missingFields[0];

  if (pending === "adults" && /^\d{1,2}$/.test(trimmed)) {
    const count = Number(trimmed);
    if (count >= 1) {
      return {
        visibleMessage: trimmed,
        submittedMessage: `There ${count === 1 ? "is" : "are"} ${count} ${count === 1 ? "adult" : "adults"}.`,
      };
    }
  }

  if (pending === "children" && /^\d{1,2}$/.test(trimmed)) {
    const count = Number(trimmed);
    return {
      visibleMessage: trimmed,
      submittedMessage: `There ${count === 1 ? "is" : "are"} ${count} ${count === 1 ? "child" : "children"}.`,
    };
  }

  if (pending === "infants" && /^\d{1,2}$/.test(trimmed)) {
    const count = Number(trimmed);
    return {
      visibleMessage: trimmed,
      submittedMessage: `There ${count === 1 ? "is" : "are"} ${count} ${count === 1 ? "infant" : "infants"}.`,
    };
  }

  if (
    (pending === "departure_date" || pending === "invalid_departure_date") &&
    /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
  ) {
    return {
      visibleMessage: trimmed,
      submittedMessage: `Departure date is ${trimmed}.`,
    };
  }

  if (
    (pending === "return_date" || pending === "invalid_return_date") &&
    /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
  ) {
    return {
      visibleMessage: trimmed,
      submittedMessage: `Return date is ${trimmed}.`,
    };
  }

  if (
    (pending === "trip_type" || pending === "conflicting_trip_type") &&
    /^(round[\s-]?trip|two[\s-]?way|return)$/i.test(trimmed)
  ) {
    return {
      visibleMessage: trimmed,
      submittedMessage: "This is a round trip.",
    };
  }

  if (
    (pending === "trip_type" || pending === "conflicting_trip_type") &&
    /^(one[\s-]?way|single)$/i.test(trimmed)
  ) {
    return {
      visibleMessage: trimmed,
      submittedMessage: "This is a one-way trip.",
    };
  }

  if (pending === "currency" && /^[A-Za-z]{3}$/.test(trimmed)) {
    return {
      visibleMessage: trimmed,
      submittedMessage: `The budget currency is ${trimmed.toUpperCase()}.`,
    };
  }

  if (pending === "origin" && /^[A-Za-z\s.-]{2,40}$/.test(trimmed) && !/\bfrom\b|\borigin\b/i.test(trimmed)) {
    return {
      visibleMessage: trimmed,
      submittedMessage: `Departure city is ${trimmed}.`,
    };
  }

  if (pending === "destination" && /^[A-Za-z\s.-]{2,40}$/.test(trimmed) && !/\bto\b|\bdestination\b/i.test(trimmed)) {
    return {
      visibleMessage: trimmed,
      submittedMessage: `Destination is ${trimmed}.`,
    };
  }

  if (pending === "origin_airport" && /^[A-Za-z]{3}$/.test(trimmed)) {
    return {
      visibleMessage: trimmed,
      submittedMessage: `Preferred departure airport is ${trimmed.toUpperCase()}.`,
    };
  }

  if (pending === "destination_airport" && /^[A-Za-z]{3}$/.test(trimmed)) {
    return {
      visibleMessage: trimmed,
      submittedMessage: `Preferred destination airport is ${trimmed.toUpperCase()}.`,
    };
  }

  return { visibleMessage: trimmed, submittedMessage: trimmed };
}

export function buildEditIntentMessage(
  field: string,
  value: string,
  currency?: string | null,
): string {
  const trimmed = value.trim();
  switch (field) {
    case "origin":
      return `Change my departure city to ${trimmed}.`;
    case "destination":
      return `Change my destination to ${trimmed}.`;
    case "departure_date":
      return `Change my departure date to ${trimmed}.`;
    case "return_date":
      return `Change my return date to ${trimmed}.`;
    case "trip_type":
      return trimmed === "ONE_WAY"
        ? "Change my trip type to one way."
        : "Change my trip type to round trip.";
    case "adults":
      return `Change the number of adults to ${trimmed}.`;
    case "children":
      return `Change the number of children to ${trimmed}.`;
    case "infants":
      return `Change the number of infants to ${trimmed}.`;
    case "total_budget":
      return currency
        ? `Change my total trip budget to ${currency.toUpperCase()} ${trimmed}.`
        : `Change my total trip budget to ${trimmed}.`;
    case "currency":
      return `Change my budget currency to ${trimmed.toUpperCase()}.`;
    case "cabin_class":
      return `Change the cabin class to ${trimmed}.`;
    case "travel_style":
      return `Change the travel style to ${trimmed}.`;
    case "non_stop":
      return trimmed === "true"
        ? "I prefer non-stop flights only."
        : "Connecting flights are okay.";
    case "flight_budget":
      return currency
        ? `Change my flight budget to ${currency.toUpperCase()} ${trimmed}.`
        : `Change my flight budget to ${trimmed}.`;
    case "hotel_budget":
      return currency
        ? `Change my hotel budget to ${currency.toUpperCase()} ${trimmed}.`
        : `Change my hotel budget to ${trimmed}.`;
    default:
      return `Update ${field.replace(/_/g, " ")} to ${trimmed}.`;
  }
}

export interface BuilderPromptParams {
  origin?: string;
  destination: string;
  tripType: TripType;
  departureDate?: string;
  returnDate?: string;
  adults: number;
  children?: number;
  infants?: number;
  budget?: string;
  currency?: string;
  cabinClass?: CabinClass | "";
  travelStyle?: TravelStyle | "";
  nonStop?: boolean;
  note?: string;
}

export function buildBuilderPrompt(params: BuilderPromptParams): string {
  const sentences: string[] = [];
  const dest = params.destination.trim();
  const orig = params.origin?.trim();
  const tripPhrase =
    params.tripType === "ONE_WAY" ? "a one-way trip" : "a round trip";

  if (orig && dest) {
    sentences.push(`Plan ${tripPhrase} from ${orig} to ${dest}.`);
  } else if (dest) {
    sentences.push(`Plan ${tripPhrase} to ${dest}.`);
  } else if (orig) {
    sentences.push(`Plan ${tripPhrase} from ${orig}.`);
  } else {
    sentences.push(`Plan ${tripPhrase}.`);
  }

  if (params.departureDate && params.tripType === "ROUND_TRIP" && params.returnDate) {
    sentences.push(
      `Depart on ${params.departureDate} and return on ${params.returnDate}.`,
    );
  } else if (params.departureDate) {
    sentences.push(`Depart on ${params.departureDate}.`);
  } else if (params.returnDate && params.tripType === "ROUND_TRIP") {
    sentences.push(`Return on ${params.returnDate}.`);
  }

  const paxParts: string[] = [
    `${params.adults} ${params.adults === 1 ? "adult" : "adults"}`,
  ];
  if (params.children && params.children > 0) {
    paxParts.push(
      `${params.children} ${params.children === 1 ? "child" : "children"}`,
    );
  }
  if (params.infants && params.infants > 0) {
    paxParts.push(
      `${params.infants} ${params.infants === 1 ? "infant" : "infants"}`,
    );
  }
  sentences.push(`The group contains ${paxParts.join(", ")}.`);

  const budgetTrimmed = params.budget?.trim();
  if (budgetTrimmed) {
    const curr = (params.currency || "INR").trim().toUpperCase();
    sentences.push(`The total trip budget is ${curr} ${budgetTrimmed}.`);
  }

  if (params.cabinClass) {
    sentences.push(
      `We prefer ${params.cabinClass.toLowerCase().replace(/_/g, " ")} class.`,
    );
  }

  if (params.travelStyle) {
    sentences.push(
      `Travel style is ${params.travelStyle.toLowerCase()}.`,
    );
  }

  if (params.nonStop) {
    sentences.push("Prefer non-stop flights when possible.");
  }

  const noteTrimmed = params.note?.trim();
  if (noteTrimmed) {
    sentences.push(`Additional preferences: ${noteTrimmed}.`);
  }

  return sentences.join(" ");
}
