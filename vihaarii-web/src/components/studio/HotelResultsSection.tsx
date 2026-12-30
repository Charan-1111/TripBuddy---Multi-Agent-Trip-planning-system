"use client";

import type { HotelResearchResult, ProviderResult } from "./types";
import { StayIcon } from "./Artwork";
import {
  cleanHotelResearchSnippet,
  sanitizeProviderErrorMessage,
  validateSafeHttpUrl,
} from "../../utils/travelResponse";

interface HotelResultsSectionProps {
  hotelResults?: ProviderResult<HotelResearchResult> | null;
  legacyText?: string | null;
  isLoading?: boolean;
  compact?: boolean;
}

export function HotelResearchCard({
  hotel,
  index,
}: {
  hotel: HotelResearchResult;
  index: number;
}) {
  const safeUrl = validateSafeHttpUrl(hotel.url);
  const summary = cleanHotelResearchSnippet(hotel.description, hotel.title);

  return (
    <article className="card-tactile card-hover-lift rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0">
      <div className="space-y-2 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="px-2.5 py-0.5 rounded-full bg-teal-soft text-10 font-mono-num font-bold truncate max-w-[200px]">
            {safeUrl ? safeUrl.hostname : `Source #${index + 1}`}
          </span>
          <span className="text-10 font-mono-num text-muted shrink-0">
            Web research
          </span>
        </div>
        <h4 className="font-bold text-sm sm:text-base text-primary m-0 leading-snug tb-clamp-2">
          {hotel.title}
        </h4>
        {summary && (
          <p className="text-xs text-secondary m-0 leading-relaxed tb-clamp-2">
            {summary}
          </p>
        )}
      </div>

      <div className="pt-2.5 border-t border-warm flex items-center justify-between gap-2 text-xs">
        {safeUrl ? (
          <a
            href={safeUrl.href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-accent hover:underline"
          >
            Open Source Guide ↗
          </a>
        ) : (
          <span className="text-muted">External source link unavailable</span>
        )}
        <span className="text-10 font-mono-num text-muted shrink-0">
          Rates unverified
        </span>
      </div>
    </article>
  );
}

export function HotelResultsSection({
  hotelResults,
  legacyText,
  isLoading = false,
  compact = false,
}: HotelResultsSectionProps) {
  if (isLoading) {
    return (
      <section
        className="space-y-4"
        aria-busy="true"
        aria-label="Loading hotel research results"
      >
        <div className="card-tactile rounded-2xl p-4 sm:p-5 space-y-2">
          <div className="tb-skeleton-line w-1-3" />
          <div className="tb-skeleton-line w-2-3" />
        </div>
        <div className={compact ? "space-y-3" : "tb-hotels-grid"}>
          <div className="card-tactile rounded-2xl p-4 space-y-2.5">
            <div className="tb-skeleton-line w-1-2" />
            <div className="tb-skeleton-line w-full" />
            <div className="tb-skeleton-line w-2-3" />
          </div>
          {!compact && (
            <div className="card-tactile rounded-2xl p-4 space-y-2.5">
              <div className="tb-skeleton-line w-1-2" />
              <div className="tb-skeleton-line w-full" />
              <div className="tb-skeleton-line w-2-3" />
            </div>
          )}
        </div>
      </section>
    );
  }

  if (!hotelResults && !legacyText) {
    return null;
  }

  if (!hotelResults && legacyText) {
    return (
      <section className="space-y-3" aria-label="Hotel Research Results">
        <div className="card-tactile rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal">
              <StayIcon className="w-4 h-4" />
              <span>Hotel Research (Legacy Format)</span>
            </span>
            <p className="text-xs text-secondary m-0 mt-1">
              Informational web results — verify live room availability and
              nightly rates directly with a booking provider.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-amber-soft text-amber text-10 font-mono-num font-bold shrink-0">
            Informational · Unverified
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

  if (!hotelResults) return null;

  const friendlyErrors = hotelResults.errors.map((err) =>
    sanitizeProviderErrorMessage(err, "hotel"),
  );

  return (
    <section className="space-y-4" aria-label="Hotel Research Results">
      <div className="card-tactile rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal">
              <StayIcon className="w-4 h-4" />
              <span>Hotel Research Results</span>
            </span>
            {hotelResults.provider && (
              <span className="px-2 py-0.5 rounded-full bg-subtle border border-warm text-10 font-mono-num text-muted uppercase">
                {hotelResults.provider}
              </span>
            )}
          </div>
          <p className="text-xs text-secondary m-0 mt-1">
            Informational hotel web research — live room inventory, ratings, and
            nightly rates must be verified directly on the source website.
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-amber-soft text-amber text-10 font-mono-num font-bold shrink-0">
          Web Research · Unverified
        </span>
      </div>

      {hotelResults.status === "FAILED" && (
        <div
          className="card-tactile rounded-2xl p-5 tb-provider-error"
          role="alert"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <h4 className="font-bold text-sm text-primary m-0">
              Hotel research could not be completed
            </h4>
            <span className="tb-danger-badge px-2.5 py-0.5 rounded-full text-10 font-mono-num font-bold uppercase shrink-0">
              Provider Error
            </span>
          </div>
          <p className="text-xs text-secondary m-0 leading-relaxed">
            {friendlyErrors[0] ??
              "Hotel research could not retrieve results right now. Your flight lookup and itinerary remain available."}
          </p>
        </div>
      )}

      {hotelResults.status === "PARTIAL_SUCCESS" && (
        <div
          className="p-3.5 rounded-2xl bg-amber-soft border border-warm text-xs text-primary space-y-1"
          role="status"
        >
          <div className="font-bold">
            Partial hotel research loaded — some searches could not be
            completed.
          </div>
          {friendlyErrors.length > 0 && (
            <div className="text-secondary">{friendlyErrors[0]}</div>
          )}
        </div>
      )}

      {(hotelResults.status === "NO_RESULTS" ||
        (hotelResults.status === "SUCCESS" &&
          hotelResults.results.length === 0) ||
        (hotelResults.status === "PARTIAL_SUCCESS" &&
          hotelResults.results.length === 0)) && (
        <div className="card-tactile rounded-2xl p-5" role="status">
          <p className="text-xs sm:text-sm text-secondary m-0 leading-relaxed">
            No hotel research results were returned for this destination yet.
          </p>
        </div>
      )}

      {hotelResults.status !== "FAILED" && hotelResults.results.length > 0 && (
        <div className={compact ? "space-y-3" : "tb-hotels-grid"}>
          {hotelResults.results.map((hotel, idx) => (
            <HotelResearchCard
              key={`${hotel.title}-${idx}`}
              hotel={hotel}
              index={idx}
            />
          ))}
        </div>
      )}
    </section>
  );
}
