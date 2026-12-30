import type {
  TravelApiRequest,
  TravelResult,
  Trip,
} from "../components/studio/types";
import {
  classifyTravelResponse,
  parseBackendErrorMessage,
} from "../utils/travelResponse";

export const TRAVEL_PROXY_ENDPOINT = "/api/travel";
const DEFAULT_TIMEOUT_MS = 90_000;

export interface SubmitTravelParams {
  message: string;
  threadId?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  signal?: AbortSignal;
  existingTrip?: Trip | null;
  fetcher?: typeof fetch;
  timeoutMs?: number;
}

export interface SubmitTravelOutcome {
  result: TravelResult;
  httpStatus: number | null;
  latencyMs: number;
  rawResponse: unknown;
  sanitizedRequest: TravelApiRequest;
}

export function buildSanitizedTravelRequest(params: {
  message: string;
  threadId?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}): { ok: true; payload: TravelApiRequest } | { ok: false; message: string } {
  const trimmedMessage = params.message.trim();
  if (!trimmedMessage) {
    return { ok: false, message: "Please enter a travel request before sending." };
  }
  if (trimmedMessage.length > 5000) {
    return {
      ok: false,
      message: "Travel messages must be 5,000 characters or fewer.",
    };
  }

  const payload: TravelApiRequest = {
    message: trimmedMessage,
  };

  if (typeof params.threadId === "string" && params.threadId.trim()) {
    payload.thread_id = params.threadId.trim();
  }

  const hasLat = params.latitude !== undefined && params.latitude !== null;
  const hasLon = params.longitude !== undefined && params.longitude !== null;

  if (hasLat !== hasLon) {
    return {
      ok: false,
      message: "Both latitude and longitude are required when sharing location.",
    };
  }

  if (hasLat && hasLon) {
    const lat = params.latitude as number;
    const lon = params.longitude as number;
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      return {
        ok: false,
        message: "Latitude must be a valid coordinate between -90 and 90.",
      };
    }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
      return {
        ok: false,
        message: "Longitude must be a valid coordinate between -180 and 180.",
      };
    }
    payload.latitude = lat;
    payload.longitude = lon;
  }

  return { ok: true, payload };
}

export async function submitTravelRequest(
  params: SubmitTravelParams,
): Promise<SubmitTravelOutcome> {
  const validated = buildSanitizedTravelRequest(params);
  if (!validated.ok) {
    return {
      result: { kind: "error", message: validated.message },
      httpStatus: null,
      latencyMs: 0,
      rawResponse: null,
      sanitizedRequest: { message: params.message.trim() },
    };
  }

  const sanitizedRequest = validated.payload;
  const fetchFn = params.fetcher ?? fetch;
  const timeoutMs = params.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const startTs =
    typeof performance !== "undefined" ? performance.now() : Date.now();

  const internalController = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => internalController.abort();
  if (params.signal) {
    if (params.signal.aborted) {
      return {
        result: { kind: "error", message: "Request cancelled.", aborted: true },
        httpStatus: null,
        latencyMs: 0,
        rawResponse: null,
        sanitizedRequest,
      };
    }
    params.signal.addEventListener("abort", onExternalAbort, { once: true });
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    internalController.abort();
  }, timeoutMs);

  try {
    const response = await fetchFn(TRAVEL_PROXY_ENDPOINT, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(sanitizedRequest),
      signal: internalController.signal,
    });

    clearTimeout(timeoutId);
    params.signal?.removeEventListener("abort", onExternalAbort);

    const endTs =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    const latencyMs = Math.max(0, Math.round(endTs - startTs));

    const contentType = response.headers?.get?.("Content-Type") ?? "";
    const text = await response.text();

    if (!text.trim()) {
      return {
        result: {
          kind: "error",
          statusCode: response.status,
          message: parseBackendErrorMessage(response.status, null),
        },
        httpStatus: response.status,
        latencyMs,
        rawResponse: null,
        sanitizedRequest,
      };
    }

    let parsedJson: unknown = null;
    if (
      contentType.includes("application/json") ||
      text.trim().startsWith("{") ||
      text.trim().startsWith("[")
    ) {
      try {
        parsedJson = JSON.parse(text) as unknown;
      } catch {
        parsedJson = null;
      }
    }

    if (parsedJson === null) {
      return {
        result: {
          kind: "error",
          statusCode: response.status,
          message: parseBackendErrorMessage(response.status, null, text),
        },
        httpStatus: response.status,
        latencyMs,
        rawResponse: { rawText: text.slice(0, 400) },
        sanitizedRequest,
      };
    }

    const result = classifyTravelResponse(
      parsedJson,
      response.status,
      text,
      params.existingTrip,
    );

    return {
      result,
      httpStatus: response.status,
      latencyMs,
      rawResponse: parsedJson,
      sanitizedRequest,
    };
  } catch (err) {
    clearTimeout(timeoutId);
    params.signal?.removeEventListener("abort", onExternalAbort);

    const endTs =
      typeof performance !== "undefined" ? performance.now() : Date.now();
    const latencyMs = Math.max(0, Math.round(endTs - startTs));

    if (err instanceof Error && err.name === "AbortError") {
      if (timedOut) {
        return {
          result: {
            kind: "error",
            statusCode: 504,
            message:
              "The travel planner took too long to respond. Please retry your request.",
          },
          httpStatus: 504,
          latencyMs,
          rawResponse: null,
          sanitizedRequest,
        };
      }
      return {
        result: {
          kind: "error",
          message: "Request cancelled.",
          aborted: true,
        },
        httpStatus: null,
        latencyMs,
        rawResponse: null,
        sanitizedRequest,
      };
    }

    return {
      result: {
        kind: "error",
        message:
          "Unable to reach the travel planning service. Check your connection and try again.",
      },
      httpStatus: null,
      latencyMs,
      rawResponse: null,
      sanitizedRequest,
    };
  }
}
