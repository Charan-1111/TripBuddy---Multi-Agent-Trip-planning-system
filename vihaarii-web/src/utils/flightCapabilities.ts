import type {
  FlightCapabilities,
  FlightProviderDataType,
  FlightProviderResult,
} from "../components/studio/types";

export const DEFAULT_FLIGHT_CAPABILITIES: FlightCapabilities = {
  live_fares: false,
  bookable_inventory: false,
  requested_date_verified: false,
  passenger_count_verified: false,
  cabin_class_verified: false,
  non_stop_verified: false,
  budget_verified: false,
};

export interface FlightDisplayPolicy {
  dataType: FlightProviderDataType;
  canShowVerifiedFares: boolean;
  canShowBookableInventory: boolean;
  canConfirmRequestedDate: boolean;
  canConfirmPassengerCount: boolean;
  canConfirmCabinClass: boolean;
  canConfirmNonStop: boolean;
  canConfirmBudget: boolean;
}

export interface FlightDisclaimers {
  heading: string;
  summaryBanner: string;
  badgeLabel: string;
  routeStripLabel: string;
  routeSubLabel: string;
  cardFootnoteLabel: string;
  cardActionNote: string;
  noResultsMessage: string;
  failedMessage: string;
  unverifiedItems: string[];
}

function formatClauseList(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

function capitalizeSentenceStart(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Derives conservative frontend display permissions from normalized backend
 * flight capabilities. Always requires explicit boolean `true`.
 */
export function getFlightDisplayPolicy(
  flightResults?: FlightProviderResult | null,
): FlightDisplayPolicy {
  const caps = flightResults?.capabilities;
  return {
    dataType:
      flightResults?.data_type === "FLIGHT_STATUS"
        ? "FLIGHT_STATUS"
        : "FLIGHT_STATUS",
    canShowVerifiedFares: caps?.live_fares === true,
    canShowBookableInventory: caps?.bookable_inventory === true,
    canConfirmRequestedDate: caps?.requested_date_verified === true,
    canConfirmPassengerCount: caps?.passenger_count_verified === true,
    canConfirmCabinClass: caps?.cabin_class_verified === true,
    canConfirmNonStop: caps?.non_stop_verified === true,
    canConfirmBudget: caps?.budget_verified === true,
  };
}

/**
 * Produces centralized, capability-aware headings, banners, and empty/error
 * notices without inventing fares, booking actions, or availability claims.
 */
export function getFlightDisclaimers(
  flightResults?: FlightProviderResult | null,
): FlightDisclaimers {
  const policy = getFlightDisplayPolicy(flightResults);

  const primaryUnverified: string[] = [];
  if (!policy.canConfirmRequestedDate) {
    primaryUnverified.push("schedules for your selected dates");
  }
  if (!policy.canShowVerifiedFares) {
    primaryUnverified.push("ticket prices");
  }
  if (!policy.canShowBookableInventory) {
    primaryUnverified.push("seat availability");
  }

  const constraintUnverified: string[] = [];
  if (!policy.canConfirmPassengerCount) {
    constraintUnverified.push("passenger counts");
  }
  if (!policy.canConfirmCabinClass) {
    constraintUnverified.push("cabin class");
  }
  if (!policy.canConfirmNonStop) {
    constraintUnverified.push("non-stop routing");
  }
  if (!policy.canConfirmBudget) {
    constraintUnverified.push("budget limits");
  }

  let summaryBanner: string;
  if (primaryUnverified.length > 0) {
    const joined = capitalizeSentenceStart(formatClauseList(primaryUnverified));
    const verb =
      primaryUnverified.length === 1 ? "has not been verified" : "have not been verified";
    summaryBanner = `These flight records are for reference. ${joined} ${verb}.`;
  } else if (constraintUnverified.length > 0) {
    const joined = formatClauseList(constraintUnverified);
    const verb =
      constraintUnverified.length === 1
        ? "has not been verified"
        : "have not been verified";
    summaryBanner = `These flight records are for reference. Trip preferences including ${joined} ${verb}, and reservations must be booked directly with an airline.`;
  } else {
    summaryBanner =
      "Flight status and schedule reference only. Confirmed reservations must be completed directly with an airline.";
  }

  const badgeLabel =
    !policy.canShowVerifiedFares && !policy.canShowBookableInventory
      ? "Status Only · No Fares"
      : !policy.canShowBookableInventory
        ? "Reference Only · Check Seats"
        : !policy.canShowVerifiedFares
          ? "Reference Only · No Fares"
          : "Status Reference";

  const routeSubLabel = !policy.canShowVerifiedFares
    ? "Fares not included"
    : !policy.canShowBookableInventory
      ? "Seats not verified"
      : "Confirm booking with airline";

  const cardActionNote = !policy.canShowVerifiedFares
    ? "Verify live fares with airline"
    : !policy.canConfirmRequestedDate
      ? "Verify dates & fares with airline"
      : "Check booking with airline";

  return {
    heading: "Flight status",
    summaryBanner,
    badgeLabel,
    routeStripLabel: "Flight Status",
    routeSubLabel,
    cardFootnoteLabel: "Flight status data only",
    cardActionNote,
    noResultsMessage:
      "No matching flight status records were returned for this route.",
    failedMessage:
      "We couldn't retrieve flight status information for this route right now.",
    unverifiedItems: [...primaryUnverified, ...constraintUnverified],
  };
}
