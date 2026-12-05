import { proxyAccountsRequest } from "@/lib/accounts-api";

export async function PATCH(request: Request) {
  return proxyAccountsRequest(request, "/account/user/details", "PATCH");
}
