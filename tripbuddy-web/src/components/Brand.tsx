import Link from "next/link";
import { TripBuddyMark } from "@/components/TripBuddyMark";

type BrandProps = {
  compact?: boolean;
  homeHref?: string;
};

export function Brand({ compact = false, homeHref = "/" }: BrandProps) {
  return (
    <Link className="brand" href={homeHref} aria-label="TripBuddy home">
      <span className="brand-mark">
        <TripBuddyMark />
      </span>
      <span className="brand-wordmark">
        <span>Trip</span><b>Buddy</b>
      </span>
      {!compact && <span className="brand-ai">TRAVEL STUDIO</span>}
    </Link>
  );
}
