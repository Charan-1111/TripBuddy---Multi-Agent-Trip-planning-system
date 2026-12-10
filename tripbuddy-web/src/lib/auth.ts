import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { proxyAccountsRequest } from "@/lib/accounts-api";

type AuthenticatedUser = {
  name: string;
};

export async function requireAuthenticatedUser(): Promise<AuthenticatedUser> {
  const accessToken = (await cookies()).get("access_token")?.value;
  if (!accessToken) {
    redirect("/");
  }

  const response = await proxyAccountsRequest(
    undefined,
    "/account/user/details",
    "GET",
    [],
    accessToken,
  );

  if (response.status === 401 || response.status === 404) {
    redirect("/");
  }

  if (!response.ok) {
    throw new Error(
      `Unable to verify the current user (accounts service returned ${response.status}).`,
    );
  }

  let profile: unknown;
  try {
    profile = await response.json();
  } catch {
    throw new Error("The accounts service returned an invalid user profile.");
  }

  if (
    typeof profile !== "object" ||
    profile === null ||
    !("name" in profile) ||
    typeof profile.name !== "string" ||
    !profile.name.trim()
  ) {
    throw new Error("The accounts service returned an invalid user profile.");
  }

  return { name: profile.name.trim() };
}
