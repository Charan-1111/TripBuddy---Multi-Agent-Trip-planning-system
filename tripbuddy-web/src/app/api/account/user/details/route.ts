import { cookies } from "next/headers";
import { proxyAccountsRequest } from "@/lib/accounts-api";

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
