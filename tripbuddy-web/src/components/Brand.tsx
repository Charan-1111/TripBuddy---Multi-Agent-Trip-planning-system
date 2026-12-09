import Link from "next/link";
import { Icon } from "@/components/Icon";

type BrandProps = {
  compact?: boolean;
  homeHref?: string;
};

export function Brand({ compact = false, homeHref = "/" }: BrandProps) {
  return (
    <Link className="brand" href={homeHref} aria-label="TripBuddy home">
      <span className="brand-mark">
        <Icon name="plane" />
      </span>
      <span>TripBuddy</span>
      {!compact && <span className="brand-ai">AI</span>}
    </Link>
  );
}
