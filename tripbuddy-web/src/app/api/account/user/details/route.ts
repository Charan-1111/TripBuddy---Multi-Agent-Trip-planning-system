import { cookies } from "next/headers";
import { proxyAccountsRequest } from "@/lib/accounts-api";

export async function GET() {
  const accessToken = (await cookies()).get("access_token")?.value;
  return proxyAccountsRequest(
    undefined,
    "/account/user/details",
    "GET",
    [],
    accessToken,
  );
}

export async function PATCH(request: Request) {
  const accessToken = (await cookies()).get("access_token")?.value;
  return proxyAccountsRequest(
    request,
    "/account/user/details",
    "PATCH",
    [],
    accessToken,
  );
}
