"use client";

import type { ChatMessage } from "./types";
import { TripBuddyLogoSvg } from "./Artwork";
import { SafeMarkdown } from "./SafeMarkdown";
import { FlightResultsSection } from "./FlightResultsSection";
import { HotelResultsSection } from "./HotelResultsSection";
import { formatCurrencyAmount, formatMissingFieldLabel } from "../../utils/travelIntent";
import { getFlightDisclaimers } from "../../utils/flightCapabilities";

interface TravelChatMessageProps {
  message: ChatMessage;
  onOpenTrip: (tripId: string) => void;
  onSwitchToBuilder?: () => void;
  onRetry?: () => void;
  isBusy?: boolean;
}

export function TravelChatMessage({
  message,
  onOpenTrip,
  onSwitchToBuilder,
  onRetry,
  isBusy = false,
}: TravelChatMessageProps) {
  if (message.role === "user") {
    return (
      <div className="tb-chat-row is-user msg-in-user">
        <div className="tb-chat-bubble is-user">{message.text}</div>
      </div>
    );
  }

  const formattedEst = message.draft
    ? formatCurrencyAmount(message.draft.estInr, message.draft.currency)
    : null;

  return (
    <div className="tb-chat-row msg-in-ai">
      <div className="tb-chat-avatar">
        <TripBuddyLogoSvg className="w-6 h-6" planeMotion="static" />
      </div>

      <div className="flex-1 min-w-0 space-y-2.5">
        <div className="tb-chat-bubble is-assistant tb-chat-markdown">
          {message.draft ? (
            <p className="m-0">
              Your <strong>{message.draft.duration}-day</strong> itinerary for{" "}
              <strong>{message.draft.destination}</strong> is ready.
            </p>
          ) : (
            <SafeMarkdown markdown={message.text} />
          )}
        </div>

        {message.clarificationFields && message.clarificationFields.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {message.clarificationFields.map((field) => (
              <span
                key={field}
                className="px-2.5 py-0.5 rounded-full bg-amber-soft text-amber text-10 font-mono-num font-bold"
              >
                Needed: {formatMissingFieldLabel(field)}
              </span>
            ))}
          </div>
        )}

        {message.isIncomplete && (
          <div className="p-3 rounded-xl bg-amber-soft border border-warm flex flex-wrap items-center justify-between gap-2.5 text-xs text-primary">
            <span>
              The itinerary could not be finalized yet. Any available flight &amp;
              stay research has been synced to Trip Studio.
            </span>
            {onRetry && (
              <button
                type="button"
                disabled={isBusy}
                onClick={onRetry}
                className="btn-primary px-3 py-1.5 rounded-lg text-11 font-bold shrink-0"
              >
                Retry Itinerary
              </button>
            )}
          </div>
        )}

        {!message.draft &&
          (message.flightResults ||
            message.legacyFlightResultsText ||
            message.hotelResults ||
            message.legacyHotelResultsText) && (
            <div className="space-y-4 pt-1">
              <FlightResultsSection
                flightResults={message.flightResults}
                legacyText={message.legacyFlightResultsText}
                compact
              />
              <HotelResultsSection
                hotelResults={message.hotelResults}
                legacyText={message.legacyHotelResultsText}
                compact
              />
            </div>
          )}

        {message.draft && (
          <div className="tb-chat-draft-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-11 font-semibold">
                <span className="px-2.5 py-1 rounded-full btn-primary">
                  {message.draft.destination}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-subtle border border-warm font-mono-num text-primary">
                  {message.draft.duration}{" "}
                  {message.draft.duration === 1 ? "Day" : "Days"}
                </span>
              </div>
              {formattedEst && (
                <div className="text-right">
                  <div className="text-10 font-mono-num uppercase text-muted">
                    Est. Total
                  </div>
                  <div className="font-mono-num font-bold text-sm text-accent">
                    {formattedEst}
                  </div>
                </div>
              )}
            </div>

            {message.draft.recs.length > 0 && (
              <div className="text-11 text-secondary space-y-1">
                {message.draft.recs.map((rec, i) => (
                  <div key={i}>💡 {rec}</div>
                ))}
              </div>
            )}

            {message.flightResults &&
              (message.flightResults.status === "SUCCESS" ||
                message.flightResults.status === "PARTIAL_SUCCESS") &&
              message.flightResults.results.length > 0 && (
                <div className="text-11 text-muted">
                  <strong className="text-secondary">Flight status:</strong>{" "}
                  {getFlightDisclaimers(message.flightResults).summaryBanner}
                </div>
              )}

            <div className="pt-2 border-t border-warm flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenTrip(message.draft!.tripId)}
                className="btn-primary btn-sheen btn-arrow-nudge px-4 py-2 rounded-xl text-xs"
              >
                Open in Trip Studio <span className="arrow-glyph">→</span>
              </button>
              {onSwitchToBuilder && (
                <button
                  type="button"
                  onClick={onSwitchToBuilder}
                  className="px-4 py-2 rounded-xl bg-surface border border-warm hover:border-strong text-xs font-bold text-primary transition"
                >
                  Open Visual Builder
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
