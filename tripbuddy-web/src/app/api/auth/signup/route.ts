const defaultAccountsApiUrl =
  "https://tripbuddy-accounts-service.onrender.com";

export async function POST(request: Request) {
  const apiUrl = (
    process.env.ACCOUNTS_API_URL ?? defaultAccountsApiUrl
  ).replace(/\/+$/, "");

  let response: Response;
  try {
    response = await fetch(`${apiUrl}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: await request.text(),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return Response.json(
      { message: "The accounts service is unavailable. Please try again." },
      { status: 502 },
    );
  }

  return new Response(await response.text(), {
    status: response.status,
    headers: {
      "Content-Type":
        response.headers.get("Content-Type") ?? "application/json",
    },
  });
}
