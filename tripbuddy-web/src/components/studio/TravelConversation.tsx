"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { TravelConversation as TravelConversationType } from "./types";
import { CHAT_STARTERS } from "./data";
import { PlaneIcon, TripBuddyLogoSvg } from "./Artwork";
import { TravelChatMessage } from "./TravelChatMessage";
import { ClarificationPanel } from "./ClarificationPanel";
import { TravelIntentSummary } from "./TravelIntentSummary";
import { PlanningStatus } from "./PlanningStatus";
import type { ClarificationFormValues } from "../../utils/travelIntent";

interface TravelConversationProps {
  conversation: TravelConversationType;
  chatInput: string;
  onChatInputChange: (val: string) => void;
  chatInputRef: RefObject<HTMLInputElement | null>;
  isBusy: boolean;
  elapsedSeconds: number;
  canRetry: boolean;
  locationNotice: string;
  sharedCoords: { latitude: number; longitude: number } | null;
  onUseCurrentLocation: () => void;
  onClearLocation: () => void;
  onSendMessage: (message?: string) => void;
  onSubmitClarification: (values: ClarificationFormValues) => void;
  onModifyIntentField: (
    field: string,
    value: string,
    currency?: string | null,
  ) => void;
  onRetry: () => void;
  onCancel: () => void;
  onStartNewTrip: () => void;
  onOpenTrip: (tripId: string) => void;
  onSwitchToBuilder?: () => void;
  estimatedTotalCost?: number | string | null;
  itineraryCurrency?: string | null;
}

export function TravelConversation({
  conversation,
  chatInput,
  onChatInputChange,
  chatInputRef,
  isBusy,
  elapsedSeconds,
  canRetry,
  locationNotice,
  sharedCoords,
  onUseCurrentLocation,
  onClearLocation,
  onSendMessage,
  onSubmitClarification,
  onModifyIntentField,
  onRetry,
  onCancel,
  onStartNewTrip,
  onOpenTrip,
  onSwitchToBuilder,
  estimatedTotalCost,
  itineraryCurrency,
}: TravelConversationProps) {
  const threadRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = threadRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [conversation.messages.length, isBusy, conversation.missingFields.length]);

  const hasSummary =
    Boolean(conversation.travelIntent) ||
    conversation.missingFields.length > 0;

  return (
    <div
      className={`tb-conversation-layout ${hasSummary ? "has-summary" : ""}`}
    >
      <div className="tb-conversation-main space-y-4">
        {(conversation.status !== "idle" ||
          conversation.messages.length > 0 ||
          conversation.threadId) && (
          <div className="tb-conv-header">
            <div className="flex items-center gap-2">
              {conversation.status === "idle" ? (
                <div className="tb-planning-pill">
                  <span className="tb-planning-dot" aria-hidden="true" />
                  <span>Conversation ready for follow-up</span>
                </div>
              ) : (
                <PlanningStatus
                  status={conversation.status}
                  elapsedSeconds={elapsedSeconds}
                  hasExistingTrip={Boolean(conversation.activeTripId)}
                  onCancel={onCancel}
                />
              )}
            </div>

            {(conversation.messages.length > 0 || conversation.threadId) && (
              <button
                type="button"
                onClick={onStartNewTrip}
                className="px-3 py-1.5 rounded-xl bg-subtle border border-warm hover:border-strong text-11 font-bold text-primary transition"
              >
                + Start New Trip
              </button>
            )}
          </div>
        )}

        {/* Message Thread */}
        <div
          id="tb-chat-thread"
          ref={threadRef}
          className="tb-chat-thread"
          aria-live="polite"
        >
          {/* Welcome Guidance */}
          <div className="tb-chat-row">
            <div className="tb-chat-avatar">
              <TripBuddyLogoSvg className="w-6 h-6" planeMotion="static" />
            </div>
            <div className="flex-1 min-w-0 space-y-3">
              <div className="tb-chat-bubble">
                Tell me where you want to go — even a short note like{" "}
                <em>&ldquo;Plan a trip to Tokyo&rdquo;</em> works. I&apos;ll ask
                only for any missing dates, departure city, or traveler counts,
                then build your itinerary.
              </div>

              {conversation.messages.length === 0 && (
                <div className="tb-prompt-chips no-scrollbar">
                  {CHAT_STARTERS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => onSendMessage(chip)}
                      disabled={isBusy}
                      className="tb-prompt-chip chip-press"
                    >
                      ✦ {chip}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {conversation.messages.map((msg) => (
            <TravelChatMessage
              key={msg.id}
              message={msg}
              onOpenTrip={onOpenTrip}
              onSwitchToBuilder={onSwitchToBuilder}
              onRetry={canRetry ? onRetry : undefined}
              isBusy={isBusy}
            />
          ))}

          {isBusy && (
            <div className="tb-chat-row msg-in-ai">
              <div className="tb-chat-avatar">
                <span className="tb-ping-dot" />
              </div>
              <div className="tb-chat-bubble is-assistant font-mono-num text-xs text-secondary flex items-center gap-2.5">
                <span>
                  {conversation.status === "updating"
                    ? "Updating your travel plan"
                    : "Charting your route"}
                </span>
                <span className="tb-typing-dots" aria-hidden="true">
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Contextual Clarification Controls */}
        {!isBusy && conversation.missingFields.length > 0 && (
          <ClarificationPanel
            missingFields={conversation.missingFields}
            travelIntent={conversation.travelIntent}
            disabled={isBusy}
            onSubmit={onSubmitClarification}
            onUseCurrentLocation={onUseCurrentLocation}
          />
        )}

        {/* Error Recovery Banner */}
        {conversation.error && (
          <div
            className="p-3.5 rounded-2xl bg-amber-soft border border-warm flex flex-wrap items-center justify-between gap-3"
            role="alert"
          >
            <div className="text-xs text-primary">
              <strong>Could not complete turn:</strong> {conversation.error}
            </div>
            {canRetry && (
              <button
                type="button"
                disabled={isBusy}
                onClick={onRetry}
                className="btn-primary px-3.5 py-1.5 rounded-xl text-xs shrink-0"
              >
                Retry Request
              </button>
            )}
          </div>
        )}

        {/* Geolocation Status / Fallback Notice */}
        {(locationNotice || sharedCoords) && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-subtle border border-warm text-11 text-secondary">
            <span>
              {locationNotice ||
                `Current location attached (${sharedCoords!.latitude.toFixed(2)}, ${sharedCoords!.longitude.toFixed(2)})`}
            </span>
            {sharedCoords && (
              <button
                type="button"
                onClick={onClearLocation}
                className="text-accent font-bold bg-transparent border-0 p-0 hover:underline"
              >
                Clear location
              </button>
            )}
          </div>
        )}

        {/* Message Composer */}
        <form
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            onSendMessage();
          }}
          className="tb-composer-box"
        >
          <button
            type="button"
            disabled={isBusy}
            onClick={onUseCurrentLocation}
            className="tb-composer-loc-btn"
            title="Use current location as departure point"
            aria-label="Use current location"
          >
            📍
          </button>
          <input
            id="tb-chat-input"
            ref={chatInputRef}
            type="text"
            autoComplete="off"
            aria-autocomplete="none"
            value={chatInput}
            disabled={isBusy}
            onChange={(e) => onChatInputChange(e.target.value)}
            placeholder={
              conversation.clarificationRequired
                ? "Reply with missing details (e.g., 2 adults, 2027-01-15)..."
                : conversation.activeTripId
                  ? "Ask to refine your itinerary, dates, or budget..."
                  : "Plan a trip from Mumbai to Tokyo..."
            }
            className="tb-composer-input"
          />
          <button
            type="submit"
            disabled={isBusy || !chatInput.trim()}
            className="btn-primary tb-chat-send"
          >
            <span className="show-sm-up">Send</span>
            <PlaneIcon className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Adjacent Travel Intent Summary */}
      {hasSummary && (
        <div className="tb-conversation-sidebar">
          <TravelIntentSummary
            intent={conversation.travelIntent}
            missingFields={conversation.missingFields}
            estimatedTotalCost={estimatedTotalCost}
            itineraryCurrency={itineraryCurrency}
            isBusy={isBusy}
            onModifyField={onModifyIntentField}
          />
        </div>
      )}
    </div>
  );
}
