"use client";

import { TripBuddyStudio } from "@/components/studio/TripBuddyStudio";

export function TravelerHomeExperience({
  travelerName: _travelerName,
}: {
  travelerName?: string;
}) {
  void _travelerName;
  return <TripBuddyStudio />;
}
