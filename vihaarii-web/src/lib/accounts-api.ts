import { NextResponse } from "next/server";

const defaultAccountsApiUrl =
  process.env.NODE_ENV === "development"
    ? "http://localhost:8000"
    : "https://tripbuddy-accounts-service.onrender.com";

type AccountsMethod = "GET" | "PATCH" | "POST";

export async function proxyAccountsRequest(
  request: Request | undefined,
  path: string,
  method: AccountsMethod,
  forwardedHeaders: string[] = [],
  accessToken?: string,
) {
  const apiUrl = (
    process.env.ACCOUNTS_API_URL ?? defaultAccountsApiUrl
  ).replace(/\/+$/, "");

  try {
    const requestHeaders = new Headers({ "Content-Type": "application/json" });
    if (accessToken) requestHeaders.set("Authorization", `Bearer ${accessToken}`);
    const body = method === "GET" ? undefined : await request?.text();

    const response = await fetch(`${apiUrl}${path}`, {
      method,
      headers: requestHeaders,
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });

    const headers = new Headers();
    const contentType = response.headers.get("Content-Type");
    if (contentType) headers.set("Content-Type", contentType);

    const setCookie = response.headers.get("Set-Cookie");
    if (setCookie) headers.set("Set-Cookie", setCookie);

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

export async function proxyAuthRequest(request: Request, path: string) {
  const response = await proxyAccountsRequest(request, path, "POST");
  if (!response.ok) return response;

  const responseBody = await response.text();
  let payload: unknown;
  try {
    payload = JSON.parse(responseBody) as unknown;
  } catch {
    return Response.json(
      { message: "The accounts service returned an invalid login response." },
      { status: 502 },
    );
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("access_token" in payload) ||
    typeof payload.access_token !== "string" ||
    !payload.access_token
  ) {
    return Response.json(
      { message: "The accounts service did not return an access token." },
      { status: 502 },
    );
  }

  const accessToken = payload.access_token;
  const sessionPayload = { ...payload };
  delete sessionPayload.access_token;

  const sessionResponse = NextResponse.json(sessionPayload, {
    status: response.status,
    headers: response.headers,
  });
  sessionResponse.cookies.set("access_token", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60,
  });

  return sessionResponse;
}
