import type {
  AccountWorkspaceState,
  CurrencyCode,
  PlanningStatus,
  TravelConversation,
  Trip,
} from "../components/studio/types";
import {
  normalizeFlightProviderResult,
  normalizeProviderResult,
  validateHotelResearchRecord,
} from "./travelResponse";
import { attachCoordsToTrip } from "./mapGeo";
import { sanitizeAccountExtras } from "./authPreferences";

const CONVERSATION_STORAGE_PREFIX = "tripbuddy_conv_v2:";
const TRIPS_STORAGE_PREFIX = "tripbuddy_trips_v2:";
const ACCOUNT_WORKSPACE_PREFIX = "tripbuddy_account_v2:";
const CURRENCY_PREF_KEY = "tripbuddy_currency_v1";
const ACTIVE_SCOPE_KEY = "tripbuddy_active_account_scope";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getSafeStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function normalizeAccountScope(rawUser?: string | null): string {
  const trimmed = rawUser?.trim().toLowerCase();
  if (!trimmed || trimmed === "traveler") {
    return "guest";
  }
  return `user:${trimmed.replace(/[^a-z0-9@._-]/g, "_")}`;
}

export function createEmptyConversation(): TravelConversation {
  const isBrowser = typeof window !== "undefined";
  const now = isBrowser ? new Date().toISOString() : "";
  const id = isBrowser
    ? `conv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    : "conv-initial";
  return {
    id,
    threadId: null,
    messages: [],
    travelIntent: null,
    missingFields: [],
    clarificationRequired: false,
    flightResults: null,
    hotelResults: null,
    legacyFlightResultsText: null,
    legacyHotelResultsText: null,
    status: "idle",
    activeTripId: null,
    error: null,
    createdAt: now,
    updatedAt: now,
  };
}

function sanitizeRestoredStatus(conv: TravelConversation): PlanningStatus {
  if (conv.status === "submitting" || conv.status === "updating") {
    if (conv.clarificationRequired) return "awaiting_clarification";
    if (conv.activeTripId) return "completed";
    return "idle";
  }
  return conv.status;
}

export function loadConversationForScope(
  accountScope: string,
  storage?: StorageLike,
): TravelConversation {
  const store = getSafeStorage(storage);
  if (!store) return createEmptyConversation();

  try {
    const previousScope = store.getItem(ACTIVE_SCOPE_KEY);
    if (previousScope && previousScope !== accountScope) {
      // Isolate sessions: remove previous scope's cached active conversation when switching accounts
      store.removeItem(`${CONVERSATION_STORAGE_PREFIX}${previousScope}`);
      store.removeItem(`${TRIPS_STORAGE_PREFIX}${previousScope}`);
    }
    store.setItem(ACTIVE_SCOPE_KEY, accountScope);

    const raw = store.getItem(`${CONVERSATION_STORAGE_PREFIX}${accountScope}`);
    if (!raw) return createEmptyConversation();

    const parsed = JSON.parse(raw) as Partial<TravelConversation>;
    if (!parsed || typeof parsed !== "object" || typeof parsed.id !== "string") {
      return createEmptyConversation();
    }

    const rawMessages = Array.isArray(parsed.messages) ? parsed.messages : [];
    const normalizedMessages = rawMessages.map((msg) => {
      if (!msg || typeof msg !== "object" || msg.flightResults === undefined) {
        return msg;
      }
      const normalized = normalizeFlightProviderResult(
        msg.flightResults,
        "aviationstack",
      );
      return {
        ...msg,
        flightResults: normalized.structured,
        ...(normalized.legacyText && !msg.legacyFlightResultsText
          ? { legacyFlightResultsText: normalized.legacyText }
          : {}),
      };
    });

    const normalizedConversationFlights = normalizeFlightProviderResult(
      parsed.flightResults,
      "aviationstack",
    );

    const restored: TravelConversation = {
      id: parsed.id,
      threadId:
        typeof parsed.threadId === "string" && parsed.threadId.trim()
          ? parsed.threadId.trim()
          : null,
      messages: normalizedMessages,
      travelIntent: parsed.travelIntent ?? null,
      missingFields: Array.isArray(parsed.missingFields)
        ? parsed.missingFields.filter((x): x is string => typeof x === "string")
        : [],
      clarificationRequired: Boolean(parsed.clarificationRequired),
      flightResults: normalizedConversationFlights.structured,
      hotelResults: normalizeProviderResult(
        parsed.hotelResults,
        validateHotelResearchRecord,
        "tavily",
      ).structured,
      legacyFlightResultsText:
        typeof parsed.legacyFlightResultsText === "string"
          ? parsed.legacyFlightResultsText
          : normalizedConversationFlights.legacyText,
      legacyHotelResultsText:
        typeof parsed.legacyHotelResultsText === "string"
          ? parsed.legacyHotelResultsText
          : null,
      status:
        typeof parsed.status === "string"
          ? (parsed.status as PlanningStatus)
          : "idle",
      activeTripId:
        typeof parsed.activeTripId === "string" ? parsed.activeTripId : null,
      error: typeof parsed.error === "string" ? parsed.error : null,
      createdAt:
        typeof parsed.createdAt === "string"
          ? parsed.createdAt
          : new Date().toISOString(),
      updatedAt:
        typeof parsed.updatedAt === "string"
          ? parsed.updatedAt
          : new Date().toISOString(),
    };

    restored.status = sanitizeRestoredStatus(restored);
    return restored;
  } catch {
    return createEmptyConversation();
  }
}

export function saveConversationForScope(
  accountScope: string,
  conversation: TravelConversation,
  storage?: StorageLike,
): void {
  const store = getSafeStorage(storage);
  if (!store) return;

  try {
    // Strip transient loading statuses and ensure no coordinates/secrets are persisted
    const safeToPersist: TravelConversation = {
      ...conversation,
      status: sanitizeRestoredStatus(conversation),
    };
    store.setItem(ACTIVE_SCOPE_KEY, accountScope);
    store.setItem(
      `${CONVERSATION_STORAGE_PREFIX}${accountScope}`,
      JSON.stringify(safeToPersist),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearConversationForScope(
  accountScope: string,
  storage?: StorageLike,
): void {
  const store = getSafeStorage(storage);
  if (!store) return;
  try {
    store.removeItem(`${CONVERSATION_STORAGE_PREFIX}${accountScope}`);
  } catch {
    // ignore
  }
}

export function loadTripsForScope(
  accountScope: string,
  storage?: StorageLike,
): Trip[] | null {
  const store = getSafeStorage(storage);
  if (!store) return null;

  try {
    const raw = store.getItem(`${TRIPS_STORAGE_PREFIX}${accountScope}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    return (parsed as Trip[]).map((trip) => {
      if (!trip || typeof trip !== "object") {
        return trip;
      }
      const withFlights =
        trip.flightResults !== undefined
          ? (() => {
              const normalized = normalizeFlightProviderResult(
                trip.flightResults,
                "aviationstack",
              );
              return {
                ...trip,
                flightResults: normalized.structured,
                ...(normalized.legacyText && !trip.legacyFlightResultsText
                  ? { legacyFlightResultsText: normalized.legacyText }
                  : {}),
              };
            })()
          : trip;
      return attachCoordsToTrip(withFlights);
    });
  } catch {
    return null;
  }
}

export function saveTripsForScope(
  accountScope: string,
  trips: Trip[],
  storage?: StorageLike,
): void {
  const store = getSafeStorage(storage);
  if (!store) return;

  try {
    store.setItem(`${TRIPS_STORAGE_PREFIX}${accountScope}`, JSON.stringify(trips));
  } catch {
    // ignore
  }
}

export function redactSensitiveData<T>(input: T): T {
  if (input === null || input === undefined) return input;
  if (Array.isArray(input)) {
    return input.map((item) => redactSensitiveData(item)) as unknown as T;
  }
  if (typeof input !== "object") return input;

  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
    const lower = key.toLowerCase();
    if (lower === "latitude" || lower === "longitude") {
      out[key] = typeof val === "number" ? "[redacted]" : val;
    } else if (
      /token|secret|password|authorization|api_key|apikey/.test(lower)
    ) {
      out[key] = "[redacted]";
    } else if (typeof val === "object" && val !== null) {
      out[key] = redactSensitiveData(val);
    } else {
      out[key] = val;
    }
  }
  return out as T;
}

export function loadAccountWorkspace(
  accountScope: string,
  storage?: StorageLike,
): Partial<AccountWorkspaceState> | null {
  const store = getSafeStorage(storage);
  if (!store) return null;

  try {
    const raw = store.getItem(`${ACCOUNT_WORKSPACE_PREFIX}${accountScope}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object"
      ? (parsed as Partial<AccountWorkspaceState>)
      : null;
  } catch {
    return null;
  }
}

export function saveAccountWorkspace(
  accountScope: string,
  state: AccountWorkspaceState,
  storage?: StorageLike,
): void {
  const store = getSafeStorage(storage);
  if (!store) return;

  try {
    const sanitized: AccountWorkspaceState = {
      ...state,
      profile: sanitizeAccountExtras(state.profile),
    };
    store.setItem(
      `${ACCOUNT_WORKSPACE_PREFIX}${accountScope}`,
      JSON.stringify(sanitized),
    );
  } catch {
    // ignore
  }
}

export function loadCurrencyPreference(
  storage?: StorageLike,
): CurrencyCode | null {
  const store = getSafeStorage(storage);
  if (!store) return null;

  try {
    const raw = store.getItem(CURRENCY_PREF_KEY);
    if (!raw) return null;
    const allowed: CurrencyCode[] = [
      "INR",
      "USD",
      "EUR",
      "GBP",
      "JPY",
      "AED",
      "SGD",
      "AUD",
      "THB",
      "CAD",
    ];
    return allowed.includes(raw as CurrencyCode) ? (raw as CurrencyCode) : null;
  } catch {
    return null;
  }
}

export function saveCurrencyPreference(
  currency: CurrencyCode,
  storage?: StorageLike,
): void {
  const store = getSafeStorage(storage);
  if (!store) return;

  try {
    store.setItem(CURRENCY_PREF_KEY, currency);
  } catch {
    // ignore
  }
}

export function clearCurrencyPreference(storage?: StorageLike): void {
  const store = getSafeStorage(storage);
  if (!store) return;

  try {
    store.removeItem(CURRENCY_PREF_KEY);
  } catch {
    // ignore
  }
}
