import { proxyAccountsRequest } from "@/lib/accounts-api";

export async function POST(request: Request) {
  return proxyAccountsRequest(request, "/auth/signup", "POST", ["X-User-ID"]);
}
