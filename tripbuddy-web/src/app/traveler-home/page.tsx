import type { Metadata } from "next";
import { TravelerHomeExperience } from "@/components/TravelerHomeExperience";
import { requireAuthenticatedUser } from "@/lib/auth";

export const instant = false;

export const metadata: Metadata = {
  title: "Traveler Home | TripBuddy",
  description:
    "Pick up where you left off, discover trip ideas, and plan your next journey with TripBuddy.",
};

export default async function TravelerHomePage() {
  const user = await requireAuthenticatedUser();
  return <TravelerHomeExperience travelerName={user.name} />;
}
