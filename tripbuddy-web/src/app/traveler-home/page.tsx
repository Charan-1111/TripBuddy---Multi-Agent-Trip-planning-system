import type { Metadata } from "next";
import { TravelerHomeExperience } from "@/components/TravelerHomeExperience";

export const instant = false;

export const metadata: Metadata = {
  title: "Traveler Home | Vihaarii",
  description:
    "Pick up where you left off, discover trip ideas, and plan your next journey with Vihaarii.",
};

export default async function TravelerHomePage() {
  return <TravelerHomeExperience travelerName="Traveler" />;
}
