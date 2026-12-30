"use client";

import type {
  FlightEndpoint,
  FlightProviderResult,
  FlightStatus,
} from "./types";
import { PlaneIcon } from "./Artwork";
import {
  getFlightDisclaimers,
  type FlightDisclaimers,
} from "../../utils/flightCapabilities";
import {
  formatFlightTimestamp,
  sanitizeProviderErrorMessage,
} from "../../utils/travelResponse";

interface FlightResultsSectionProps {
  flightResults?: FlightProviderResult | null;
  legacyText?: string | null;
  isLoading?: boolean;
  compact?: boolean;
}

function getFlightStatusStyle(status: string | null): {
  label: string;
  className: string;
} {
  const normalized = (status ?? "").trim().toLowerCase();
  if (!normalized) {
    return { label: "Status unknown", className: "bg-subtle text-secondary" };
  }
  if (normalized === "cancelled" || normalized === "canceled") {
    return { label: status!.trim(), className: "tb-danger-badge" };
  }
  if (
    normalized === "delayed" ||
    normalized === "diverted" ||
    normalized === "incident"
  ) {
    return { label: status!.trim(), className: "bg-amber-soft text-amber" };
  }
  if (normalized === "active" || normalized === "en-route") {
    return { label: status!.trim(), className: "bg-accent-soft text-accent" };
  }
  if (normalized === "scheduled" || normalized === "landed") {
    return { label: status!.trim(), className: "bg-teal-soft text-teal" };
  }
  return { label: status!.trim(), className: "bg-subtle text-primary" };
}

function renderEndpointMeta(endpoint: FlightEndpoint): string[] {
  const parts: string[] = [];
  if (endpoint.terminal) {
    parts.push(`Terminal ${endpoint.terminal}`);
  }
  if (endpoint.gate) {
    parts.push(`Gate ${endpoint.gate}`);
  }
  if (endpoint.delay_minutes !== null) {
    parts.push(
      endpoint.delay_minutes > 0
        ? `Delayed ${endpoint.delay_minutes}m`
        : "On time",
    );
  }
  return parts;
}

export function FlightStatusCard({
  flight,
  disclaimers = getFlightDisclaimers(null),
}: {
  flight: FlightStatus;
  disclaimers?: FlightDisclaimers;
}) {
  const depTime = formatFlightTimestamp(flight.departure.scheduled_time);
  const arrTime = formatFlightTimestamp(flight.arrival.scheduled_time);
  const badge = getFlightStatusStyle(flight.status);
  const depMeta = renderEndpointMeta(flight.departure);
  const arrMeta = renderEndpointMeta(flight.arrival);

  return (
    <article className="card-tactile card-hover-lift rounded-3xl p-5 flex flex-col justify-between gap-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl bg-hero text-white flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <PlaneIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm text-primary truncate">
                {flight.airline ?? "Airline unavailable"}
              </div>
              <div className="text-xs font-mono-num text-muted">
                {flight.flight_number
                  ? `Flight ${flight.flight_number}`
                  : "Flight number unavailable"}
              </div>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-11 font-mono-num font-bold uppercase shrink-0 ${badge.className}`}
          >
            {badge.label}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-canvas border border-warm flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-mono-num font-bold text-xl text-primary">
              {flight.departure.iata ?? "---"}
            </div>
            <div className="font-mono-num text-xs font-bold text-primary mt-0.5">
              {depTime.timeLabel}
            </div>
            {(depTime.dateLabel || depTime.timezoneLabel) && (
              <div className="font-mono-num text-10 text-muted">
                {[
                  depTime.dateLabel ? `Record: ${depTime.dateLabel}` : "",
                  depTime.timezoneLabel,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            )}
          </div>

          <div className="flex-1 flex flex-col items-center text-center px-2">
            <div className="text-10 font-mono-num text-muted uppercase">
              {disclaimers.routeStripLabel}
            </div>
            <div className="w-full flex items-center gap-1 my-1" aria-hidden="true">
              <div className="flex-1 border-t border-dashed border-strong" />
              <span className="text-accent flight-cruise">
                <PlaneIcon className="w-3.5 h-3.5" />
              </span>
              <div className="flex-1 border-t border-dashed border-strong" />
            </div>
            <div className="text-10 text-muted">{disclaimers.routeSubLabel}</div>
          </div>

          <div className="text-right min-w-0">
            <div className="font-mono-num font-bold text-xl text-primary">
              {flight.arrival.iata ?? "---"}
            </div>
            <div className="font-mono-num text-xs font-bold text-primary mt-0.5">
              {arrTime.timeLabel}
            </div>
            {(arrTime.dateLabel || arrTime.timezoneLabel) && (
              <div className="font-mono-num text-10 text-muted">
                {[
                  arrTime.dateLabel ? `Record: ${arrTime.dateLabel}` : "",
                  arrTime.timezoneLabel,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            )}
          </div>
        </div>

        {(flight.departure.airport ||
          flight.arrival.airport ||
          depMeta.length > 0 ||
          arrMeta.length > 0) && (
          <div className="tb-flight-leg-grid text-11">
            {(flight.departure.airport || depMeta.length > 0) && (
              <div className="p-2.5 rounded-xl bg-subtle/55 border border-warm space-y-0.5">
                {flight.departure.airport && (
                  <div className="font-bold text-primary truncate">
                    Dep: {flight.departure.airport}
                  </div>
                )}
                {depMeta.length > 0 && (
                  <div className="font-mono-num text-muted">
                    {depMeta.join(" · ")}
                  </div>
                )}
              </div>
            )}
            {(flight.arrival.airport || arrMeta.length > 0) && (
              <div className="p-2.5 rounded-xl bg-subtle/55 border border-warm space-y-0.5">
                {flight.arrival.airport && (
                  <div className="font-bold text-primary truncate">
                    Arr: {flight.arrival.airport}
                  </div>
                )}
                {arrMeta.length > 0 && (
                  <div className="font-mono-num text-muted">
                    {arrMeta.join(" · ")}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-dashed border-warm flex flex-wrap items-center justify-between gap-2 text-11 text-muted">
        <span>{disclaimers.cardFootnoteLabel}</span>
        <span className="font-mono-num font-semibold text-amber">
          {disclaimers.cardActionNote}
        </span>
      </div>
    </article>
  );
}

export function FlightResultsSection({
  flightResults,
  legacyText,
  isLoading = false,
  compact = false,
}: FlightResultsSectionProps) {
  if (isLoading) {
    return (
      <section
        className="space-y-4"
        aria-busy="true"
        aria-label="Loading flight status results"
      >
        <div className="card-tactile rounded-2xl p-4 sm:p-5 space-y-2">
          <div className="tb-skeleton-line w-1-3" />
          <div className="tb-skeleton-line w-2-3" />
        </div>
        <div className={compact ? "space-y-3" : "tb-flights-stays-grid"}>
          <div className="card-tactile rounded-3xl p-5 space-y-3">
            <div className="tb-skeleton-line w-1-2" />
            <div className="tb-skeleton-block" />
            <div className="tb-skeleton-line w-2-3" />
          </div>
          {!compact && (
            <div className="card-tactile rounded-3xl p-5 space-y-3">
              <div className="tb-skeleton-line w-1-2" />
              <div className="tb-skeleton-block" />
              <div className="tb-skeleton-line w-2-3" />
            </div>
          )}
        </div>
      </section>
    );
  }

  if (!flightResults && !legacyText) {
    return null;
  }

  const disclaimers = getFlightDisclaimers(flightResults);

  if (!flightResults && legacyText) {
    return (
      <section className="space-y-3" aria-label="Flight Status">
        <div className="card-tactile rounded-2xl p-4 sm:p-5 tb-flight-intel flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent">
              <PlaneIcon className="w-4 h-4" />
              <span>{disclaimers.heading} (Legacy Format)</span>
            </span>
            <p className="text-xs text-secondary m-0 mt-1">
              {disclaimers.summaryBanner}
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-amber-soft text-amber text-10 font-mono-num font-bold shrink-0">
            Status Only
          </span>
        </div>
        <div className="card-tactile rounded-2xl p-5">
          <p className="text-xs sm:text-sm text-secondary m-0 tb-pre-line leading-relaxed">
            {legacyText}
          </p>
        </div>
      </section>
    );
  }

  if (!flightResults) return null;

  const friendlyErrors = flightResults.errors.map((err) =>
    sanitizeProviderErrorMessage(err, "flight"),
  );

  return (
    <section className="space-y-4" aria-label="Flight Status">
      <div className="card-tactile rounded-2xl p-4 sm:p-5 tb-flight-intel flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent">
              <PlaneIcon className="w-4 h-4" />
              <span>{disclaimers.heading}</span>
            </span>
            {flightResults.provider && (
              <span className="px-2 py-0.5 rounded-full bg-subtle border border-warm text-10 font-mono-num text-muted">
                Source: {flightResults.provider}
              </span>
            )}
          </div>
          <p className="text-xs text-secondary m-0 mt-1" role="note">
            {disclaimers.summaryBanner}
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-amber-soft text-amber text-10 font-mono-num font-bold shrink-0">
          {disclaimers.badgeLabel}
        </span>
      </div>

      {flightResults.status === "FAILED" && (
        <div
          className="card-tactile rounded-2xl p-5 tb-provider-error"
          role="alert"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <h4 className="font-bold text-sm text-primary m-0">
              {disclaimers.failedMessage}
            </h4>
            <span className="tb-danger-badge px-2.5 py-0.5 rounded-full text-10 font-mono-num font-bold uppercase shrink-0">
              Provider Error
            </span>
          </div>
          <p className="text-xs text-secondary m-0 leading-relaxed">
            {friendlyErrors[0] ??
              "The flight status service could not return data for this route right now. Your hotel research and itinerary remain unaffected."}
          </p>
        </div>
      )}

      {flightResults.status === "PARTIAL_SUCCESS" && (
        <div
          className="p-3.5 rounded-2xl bg-amber-soft border border-warm text-xs text-primary space-y-1"
          role="status"
        >
          <div className="font-bold">
            Partial flight results loaded — some flight lookups could not be
            completed.
          </div>
          {friendlyErrors.length > 0 && (
            <div className="text-secondary">{friendlyErrors[0]}</div>
          )}
        </div>
      )}

      {(flightResults.status === "NO_RESULTS" ||
        (flightResults.status === "SUCCESS" &&
          flightResults.results.length === 0) ||
        (flightResults.status === "PARTIAL_SUCCESS" &&
          flightResults.results.length === 0)) && (
        <div className="card-tactile rounded-2xl p-5" role="status">
          <p className="text-xs sm:text-sm text-secondary m-0 leading-relaxed">
            {disclaimers.noResultsMessage} Check airline schedules directly for
            future dates or fares.
          </p>
        </div>
      )}

      {flightResults.status !== "FAILED" && flightResults.results.length > 0 && (
        <div className={compact ? "space-y-3" : "tb-flights-stays-grid"}>
          {flightResults.results.map((flight, idx) => (
            <FlightStatusCard
              key={`${flight.flight_number ?? "flight"}-${flight.departure.iata ?? "dep"}-${flight.arrival.iata ?? "arr"}-${idx}`}
              flight={flight}
              disclaimers={disclaimers}
            />
          ))}
        </div>
      )}
    </section>
  );
}
