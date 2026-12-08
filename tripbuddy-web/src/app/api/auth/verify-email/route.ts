import { proxyAuthRequest } from "@/lib/accounts-api";

export async function POST(request: Request) {
  return proxyAuthRequest(request, "/auth/verify/email");
}
