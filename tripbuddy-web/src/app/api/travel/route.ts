type TravelRequestBody = {
  message: string;
  latitude: number;
  longitude: number;
  thread_id?: string;
};

const defaultTravelApiUrl =
  "https://tripbuddy-backend-09i5.onrender.com";

function isTravelRequestBody(value: unknown): value is TravelRequestBody {
  return (
    typeof value === "object" &&
    value !== null &&
    "message" in value &&
    typeof value.message === "string" &&
    "latitude" in value &&
    typeof value.latitude === "number" &&
    Number.isFinite(value.latitude) &&
    "longitude" in value &&
    typeof value.longitude === "number" &&
    Number.isFinite(value.longitude) &&
    (!("thread_id" in value) || typeof value.thread_id === "string")
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "Invalid travel request." }, { status: 400 });
  }

  if (
    !isTravelRequestBody(body) ||
    !body.message.trim() ||
    body.message.length > 5000
  ) {
    return Response.json(
      { message: "Enter a trip prompt of 1 to 5,000 characters." },
      { status: 400 },
    );
  }

  const apiUrl = (
    process.env.TRAVEL_API_URL ?? defaultTravelApiUrl
  ).replace(/\/+$/, "");

  try {
    const response = await fetch(`${apiUrl}/api/travel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(120_000),
    });
    const contentType = response.headers.get("Content-Type");

    return new Response(await response.text(), {
      status: response.status,
      headers: contentType ? { "Content-Type": contentType } : undefined,
    });
  } catch {
    return Response.json(
      { message: "Trip planning is temporarily unavailable. Please try again." },
      { status: 502 },
    );
  }
}
