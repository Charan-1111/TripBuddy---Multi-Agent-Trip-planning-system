const defaultAccountsApiUrl =
  "https://tripbuddy-accounts-service.onrender.com";

export async function POST(request: Request) {
  const apiUrl = (
    process.env.ACCOUNTS_API_URL ?? defaultAccountsApiUrl
  ).replace(/\/+$/, "");

  try {
    const response = await fetch(`${apiUrl}/auth/verify/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: await request.text(),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });

    return new Response(await response.text(), {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("Content-Type") ?? "application/json",
      },
    });
  } catch {
    return Response.json(
      { message: "The accounts service is unavailable. Please try again." },
      { status: 502 },
    );
  }
}
