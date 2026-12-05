const defaultAccountsApiUrl =
  process.env.NODE_ENV === "development"
    ? "http://localhost:8000"
    : "https://tripbuddy-accounts-service.onrender.com";

type AccountsMethod = "PATCH" | "POST";

export async function proxyAccountsRequest(
  request: Request,
  path: string,
  method: AccountsMethod,
  forwardedHeaders: string[] = [],
) {
  const apiUrl = (
    process.env.ACCOUNTS_API_URL ?? defaultAccountsApiUrl
  ).replace(/\/+$/, "");

  try {
    const response = await fetch(`${apiUrl}${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: await request.text(),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });

    const headers = new Headers();
    const contentType = response.headers.get("Content-Type");
    if (contentType) headers.set("Content-Type", contentType);

    for (const name of forwardedHeaders) {
      const value = response.headers.get(name);
      if (value) headers.set(name, value);
    }

    return new Response(await response.text(), {
      status: response.status,
      headers,
    });
  } catch {
    return Response.json(
      { message: "The accounts service is unavailable. Please try again." },
      { status: 502 },
    );
  }
}
