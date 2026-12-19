type TravelProxyPayload = {
  message: string;
  thread_id?: string;
  latitude?: number;
  longitude?: number;
};

const defaultTravelApiUrl = "https://tripbuddy-backend-09i5.onrender.com";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateProxyRequest(
  raw: unknown,
): { ok: true; data: TravelProxyPayload } | { ok: false; message: string } {
  if (!isRecord(raw)) {
    return { ok: false, message: "Invalid travel request." };
  }

  if (typeof raw.message !== "string") {
    return { ok: false, message: "Message must be a non-empty string." };
  }

  const trimmedMessage = raw.message.trim();
  if (!trimmedMessage || trimmedMessage.length > 5000) {
    return {
      ok: false,
      message: "Enter a trip prompt of 1 to 5,000 characters.",
    };
  }

  const payload: TravelProxyPayload = { message: trimmedMessage };

  if (raw.thread_id !== undefined && raw.thread_id !== null) {
    if (typeof raw.thread_id !== "string" || !raw.thread_id.trim()) {
      return {
        ok: false,
        message: "thread_id must be a non-empty string when provided.",
      };
    }
    payload.thread_id = raw.thread_id.trim();
  }

  const hasLat = raw.latitude !== undefined && raw.latitude !== null;
  const hasLon = raw.longitude !== undefined && raw.longitude !== null;

  if (hasLat !== hasLon) {
    return {
      ok: false,
      message: "Both latitude and longitude are required when providing coordinates.",
    };
  }

  if (hasLat && hasLon) {
    if (
      typeof raw.latitude !== "number" ||
      !Number.isFinite(raw.latitude) ||
      raw.latitude < -90 ||
      raw.latitude > 90
    ) {
      return {
        ok: false,
        message: "latitude must be a valid number between -90 and 90.",
      };
    }
    if (
      typeof raw.longitude !== "number" ||
      !Number.isFinite(raw.longitude) ||
      raw.longitude < -180 ||
      raw.longitude > 180
    ) {
      return {
        ok: false,
        message: "longitude must be a valid number between -180 and 180.",
      };
    }
    payload.latitude = raw.latitude;
    payload.longitude = raw.longitude;
  }

  return { ok: true, data: payload };
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json({ message: "Invalid JSON travel request." }, { status: 400 });
  }

  const validated = validateProxyRequest(rawBody);
  if (!validated.ok) {
    return Response.json({ message: validated.message }, { status: 400 });
  }

  const apiUrl = (
    process.env.TRAVEL_API_URL ?? defaultTravelApiUrl
  ).replace(/\/+$/, "");

  try {
    const response = await fetch(`${apiUrl}/api/travel`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(validated.data),
      cache: "no-store",
      signal: AbortSignal.timeout(120_000),
    });

    const contentType = response.headers.get("Content-Type") ?? "";
    const text = await response.text();

    if (contentType.includes("application/json")) {
      return new Response(text, {
        status: response.status,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (!response.ok) {
      return Response.json(
        {
          success: false,
          message: `Travel service returned status ${response.status}. Please try again.`,
        },
        { status: response.status >= 400 ? response.status : 502 },
      );
    }

    return Response.json(
      {
        success: false,
        message: "Travel service returned an unexpected response format.",
      },
      { status: 502 },
    );
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return Response.json(
      {
        success: false,
        message: isTimeout
          ? "The travel planner timed out while building your trip. Please try again."
          : "Trip planning is temporarily unavailable. Please try again.",
      },
      { status: isTimeout ? 504 : 502 },
    );
  }
}
