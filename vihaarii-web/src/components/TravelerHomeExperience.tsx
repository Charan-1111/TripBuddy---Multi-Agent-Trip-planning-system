"use client";

import { TripBuddyStudio } from "@/components/studio/TripBuddyStudio";

export function TravelerHomeExperience({
  travelerName,
}: {
  travelerName?: string;
}) {
  return <TripBuddyStudio accountUser={travelerName} />;
}
