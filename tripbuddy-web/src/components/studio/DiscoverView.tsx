"use client";

import { useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import type {
  CabinClass,
  CommunityGem,
  CurrencyCode,
  PlannerTab,
  TravelConversation as TravelConversationType,
  TravelStyle,
  TripType,
} from "./types";
import {
  CURRENCY_OPTIONS,
  CURATED_STARTER_TRIPS,
  DESTINATION_PRESETS,
  TRENDING_GEMS,
  formatMoney,
} from "./data";
import {
  getEmptyDateSnapshot,
  getTodayIsoDate,
  subscribeNoop,
  type ClarificationFormValues,
} from "../../utils/travelIntent";
import {
  DestinationBannerSvg,
  HeroBackdropSvg,
  PinIcon,
  SparkleIcon,
} from "./Artwork";
import { TravelConversation } from "./TravelConversation";

export interface VisualBuilderState {
  origin: string;
  destination: string;
  tripType: TripType;
  departureDate: string;
  returnDate: string;
  adults: number;
  children: number;
  infants: number;
  budget: string;
  currency: string;
  cabinClass: CabinClass | "";
  travelStyle: TravelStyle | "";
  nonStop: boolean;
  showNote: boolean;
  note: string;
}

interface DiscoverViewProps {
  plannerTab: PlannerTab;
  onSwitchPlannerTab: (tab: PlannerTab) => void;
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
  onSendMessage: (overridePrompt?: string) => void;
  onSubmitClarification: (values: ClarificationFormValues) => void;
  onModifyIntentField: (
    field: string,
    value: string,
    currency?: string | null,
  ) => void;
  onRetry: () => void;
  onCancel: () => void;
  onStartNewTrip: () => void;
  builder: VisualBuilderState;
  builderDestRef: RefObject<HTMLInputElement | null>;
  onUpdateBuilder: (patch: Partial<VisualBuilderState>) => void;
  onRunBuildTrip: () => void;
  onPreviewSampleDelhi: () => void;
  onOpenStarterTrip: (destination: string, days: number) => void;
  onOpenTripById: (tripId: string) => void;
  onJumpToActiveStudio: () => void;
  onAddGemToActiveTrip: (gem: CommunityGem) => void;
  activeDestinationName: string;
  activeDayNumber: number;
  currency: CurrencyCode;
  estimatedTotalCost?: number | string | null;
  itineraryCurrency?: string | null;
  onGoToCommunity: () => void;
}

export function DiscoverView({
  plannerTab,
  onSwitchPlannerTab,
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
  builder,
  builderDestRef,
  onUpdateBuilder,
  onRunBuildTrip,
  onPreviewSampleDelhi,
  onOpenStarterTrip,
  onOpenTripById,
  onJumpToActiveStudio,
  onAddGemToActiveTrip,
  activeDestinationName,
  activeDayNumber,
  currency,
  estimatedTotalCost,
  itineraryCurrency,
  onGoToCommunity,
}: DiscoverViewProps) {
  const today = useSyncExternalStore(
    subscribeNoop,
    getTodayIsoDate,
    getEmptyDateSnapshot,
  );
  const hasInvalidDateOrder =
    Boolean(builder.departureDate) &&
    builder.tripType === "ROUND_TRIP" &&
    Boolean(builder.returnDate) &&
    builder.returnDate < builder.departureDate;

  const canSubmitBuilder =
    !isBusy &&
    !hasInvalidDateOrder &&
    (Boolean(builder.destination.trim()) || Boolean(builder.origin.trim()));

  return (
    <div className="pb-8">
      {/* Hero */}
      <section className="tb-hero-section">
        <HeroBackdropSvg />
        <div className="tb-hero-container tb-hero-centered">
          <div className="tb-hero-inner-centered">
            <span className="tb-hero-badge hero-enter-1">
              <span className="tb-hero-badge-dot" />
              <span>Vihaarii Multi-Agent Travel Studio</span>
            </span>
            <h1 className="tb-hero-title hero-enter-2">
              Craft journeys that feel like{" "}
              <span className="italic font-normal" style={{ color: "#F9D9C8" }}>
                postcards
              </span>
              , not spreadsheets.
            </h1>
            <p className="tb-hero-subtitle hero-enter-3">
              Start with a short idea or build every detail visually — Vihaarii
              clarifies missing dates, travelers, and origin cities before
              assembling your itinerary.
            </p>
          </div>
        </div>
      </section>

      {/* Overlapping Planner Card */}
      <section className="tb-planner-wrap" id="planner">
        <div className="card-tactile tb-planner-card">
          <div className="tb-planner-header">
            <div className="tb-planner-tab-group">
              <div
                aria-hidden="true"
                className="tb-planner-slider"
                style={{
                  transform:
                    plannerTab === "builder"
                      ? "translate3d(calc(100% + 4px), 0, 0)"
                      : "translate3d(0, 0, 0)",
                }}
              />
              <button
                type="button"
                onClick={() => onSwitchPlannerTab("chat")}
                className={`tb-planner-tab-btn chip-press ${plannerTab === "chat" ? "is-active" : ""}`}
              >
                <span className="text-accent flex items-center">
                  <SparkleIcon className="w-4 h-4" />
                </span>
                <span className="show-xs-only">Ask AI</span>
                <span className="show-sm-up">Ask Vihaarii AI</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchPlannerTab("builder")}
                className={`tb-planner-tab-btn chip-press ${plannerTab === "builder" ? "is-active" : ""}`}
              >
                <span className="text-teal flex items-center">
                  <PinIcon className="w-4 h-4" />
                </span>
                <span className="show-xs-only">Trip Builder</span>
                <span className="show-sm-up">Visual Trip Builder</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onPreviewSampleDelhi}
                className="text-11 font-mono-num font-bold text-teal bg-transparent border-0 p-0 hover:underline"
              >
                Preview 7-Day Delhi Sample ↗
              </button>
            </div>
          </div>

          <div className="tb-tab-stage">
          {plannerTab === "chat" ? (
            <div key="chat-tab" className="tb-planner-body subtab-enter-left">
              <TravelConversation
                conversation={conversation}
                chatInput={chatInput}
                onChatInputChange={onChatInputChange}
                chatInputRef={chatInputRef}
                isBusy={isBusy}
                elapsedSeconds={elapsedSeconds}
                canRetry={canRetry}
                locationNotice={locationNotice}
                sharedCoords={sharedCoords}
                onUseCurrentLocation={onUseCurrentLocation}
                onClearLocation={onClearLocation}
                onSendMessage={onSendMessage}
                onSubmitClarification={onSubmitClarification}
                onModifyIntentField={onModifyIntentField}
                onRetry={onRetry}
                onCancel={onCancel}
                onStartNewTrip={onStartNewTrip}
                onOpenTrip={onOpenTripById}
                onSwitchToBuilder={() => onSwitchPlannerTab("builder")}
                estimatedTotalCost={estimatedTotalCost}
                itineraryCurrency={itineraryCurrency}
              />
            </div>
          ) : (
            <form
              key="builder-tab"
              onSubmit={(e) => {
                e.preventDefault();
                if (canSubmitBuilder) onRunBuildTrip();
              }}
              className="tb-planner-body space-y-5 subtab-enter-right"
            >
              <div className="tb-builder-grid">
                <div className="tb-col-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label
                      className="tb-field-label"
                      htmlFor="tb-origin-input"
                      style={{ marginBottom: 0 }}
                    >
                      Departure City
                    </label>
                    <button
                      type="button"
                      onClick={onUseCurrentLocation}
                      className="text-10 font-bold text-teal bg-transparent border-0 p-0 hover:underline"
                    >
                      📍 Use current location
                    </button>
                  </div>
                  <input
                    id="tb-origin-input"
                    type="text"
                    value={builder.origin}
                    onChange={(e) => onUpdateBuilder({ origin: e.target.value })}
                    placeholder="e.g., Mumbai, London, or airport code"
                    className="input-tactile w-full rounded-2xl px-3.5 py-2.5 text-sm font-semibold"
                  />
                  {locationNotice && (
                    <div className="text-10 text-accent mt-1">
                      {locationNotice}
                    </div>
                  )}
                  {sharedCoords && !locationNotice && (
                    <div className="flex items-center justify-between text-10 font-mono-num text-muted mt-1">
                      <span>
                        Location shared ({sharedCoords.latitude.toFixed(2)},{" "}
                        {sharedCoords.longitude.toFixed(2)})
                      </span>
                      <button
                        type="button"
                        onClick={onClearLocation}
                        className="text-accent font-bold bg-transparent border-0 p-0 hover:underline"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>

                <div className="tb-col-4">
                  <label className="tb-field-label" htmlFor="tb-dest-input">
                    Destination
                  </label>
                  <div className="tb-dest-input-wrap">
                    <span className="tb-dest-icon">
                      <PinIcon className="w-4 h-4" />
                    </span>
                    <input
                      id="tb-dest-input"
                      ref={builderDestRef}
                      type="text"
                      value={builder.destination}
                      onChange={(e) =>
                        onUpdateBuilder({ destination: e.target.value })
                      }
                      placeholder="Where to? (e.g., Tokyo)"
                      className="input-tactile tb-dest-input"
                      style={{ paddingRight: builder.destination ? 36 : undefined }}
                    />
                    {builder.destination && (
                      <button
                        type="button"
                        onClick={() => onUpdateBuilder({ destination: "" })}
                        className="tb-dest-clear"
                        aria-label="Clear destination"
                      >
                        ×
                      </button>
                    )}
                  </div>
                  <div className="tb-preset-pills no-scrollbar">
                    {DESTINATION_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => onUpdateBuilder({ destination: preset })}
                        className={`tb-preset-pill chip-press ${builder.destination.toLowerCase() === preset.toLowerCase() ? "is-active" : ""}`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="tb-col-4">
                  <span className="tb-field-label">Trip Type</span>
                  <div className="tb-mode-grid">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBuilder({ tripType: "ROUND_TRIP" })
                      }
                      className={`tb-mode-btn ${builder.tripType === "ROUND_TRIP" ? "is-active" : ""}`}
                    >
                      Round trip
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBuilder({
                          tripType: "ONE_WAY",
                          returnDate: "",
                        })
                      }
                      className={`tb-mode-btn ${builder.tripType === "ONE_WAY" ? "is-active" : ""}`}
                    >
                      One way
                    </button>
                  </div>
                </div>
              </div>

              {/* Dates & Passengers Row */}
              <div className="tb-builder-grid">
                <div className="tb-col-3">
                  <label className="tb-field-label" htmlFor="tb-dep-date">
                    Departure Date
                  </label>
                  <input
                    id="tb-dep-date"
                    type="date"
                    min={today || undefined}
                    value={builder.departureDate}
                    onChange={(e) =>
                      onUpdateBuilder({ departureDate: e.target.value })
                    }
                    className="input-tactile tb-select-input font-mono-num"
                  />
                </div>

                {builder.tripType === "ROUND_TRIP" && (
                  <div className="tb-col-3">
                    <label className="tb-field-label" htmlFor="tb-ret-date">
                      Return Date
                    </label>
                    <input
                      id="tb-ret-date"
                      type="date"
                      min={builder.departureDate || today || undefined}
                      value={builder.returnDate}
                      onChange={(e) =>
                        onUpdateBuilder({ returnDate: e.target.value })
                      }
                      className="input-tactile tb-select-input font-mono-num"
                    />
                  </div>
                )}

                <div className="tb-col-2">
                  <span className="tb-field-label">Adults</span>
                  <div className="input-tactile tb-stepper">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBuilder({
                          adults: Math.max(1, builder.adults - 1),
                        })
                      }
                      className="tb-stepper-btn"
                      aria-label="Decrease adults"
                    >
                      −
                    </button>
                    <span className="text-sm font-mono-num font-bold">
                      {builder.adults}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBuilder({
                          adults: Math.min(20, builder.adults + 1),
                        })
                      }
                      className="tb-stepper-btn"
                      aria-label="Increase adults"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="tb-col-2">
                  <span className="tb-field-label">Children</span>
                  <div className="input-tactile tb-stepper">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBuilder({
                          children: Math.max(0, builder.children - 1),
                        })
                      }
                      className="tb-stepper-btn"
                      aria-label="Decrease children"
                    >
                      −
                    </button>
                    <span className="text-sm font-mono-num font-bold">
                      {builder.children}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBuilder({
                          children: Math.min(15, builder.children + 1),
                        })
                      }
                      className="tb-stepper-btn"
                      aria-label="Increase children"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="tb-col-2">
                  <span className="tb-field-label">Infants</span>
                  <div className="input-tactile tb-stepper">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBuilder({
                          infants: Math.max(0, builder.infants - 1),
                        })
                      }
                      className="tb-stepper-btn"
                      aria-label="Decrease infants"
                    >
                      −
                    </button>
                    <span className="text-sm font-mono-num font-bold">
                      {builder.infants}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBuilder({
                          infants: Math.min(10, builder.infants + 1),
                        })
                      }
                      className="tb-stepper-btn"
                      aria-label="Increase infants"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Budget & Preferences Row */}
              <div className="tb-builder-grid" style={{ alignItems: "start" }}>
                <div className="tb-col-4">
                  <label className="tb-field-label" htmlFor="tb-budget-input">
                    Total Budget (Optional)
                  </label>
                  <div className="flex gap-2 min-w-0">
                    <select
                      aria-label="Budget currency"
                      value={builder.currency}
                      onChange={(e) =>
                        onUpdateBuilder({ currency: e.target.value })
                      }
                      className="input-tactile rounded-2xl px-3 py-2 text-xs font-mono-num"
                    >
                      {CURRENCY_OPTIONS.map((opt) => (
                        <option key={opt.code} value={opt.code}>
                          {opt.code}
                        </option>
                      ))}
                    </select>
                    <input
                      id="tb-budget-input"
                      type="number"
                      min={1}
                      value={builder.budget}
                      onChange={(e) =>
                        onUpdateBuilder({ budget: e.target.value })
                      }
                      placeholder="e.g., 200000"
                      className="input-tactile flex-1 min-w-0 rounded-2xl px-3.5 py-2 text-sm font-mono-num font-semibold"
                    />
                  </div>
                </div>

                <div className="tb-col-4">
                  <label className="tb-field-label" htmlFor="tb-cabin-select">
                    Cabin Class (Optional)
                  </label>
                  <select
                    id="tb-cabin-select"
                    value={builder.cabinClass}
                    onChange={(e) =>
                      onUpdateBuilder({
                        cabinClass: e.target.value as CabinClass | "",
                      })
                    }
                    className="input-tactile tb-select-input"
                  >
                    <option value="">No preference</option>
                    <option value="ECONOMY">Economy</option>
                    <option value="PREMIUM_ECONOMY">Premium Economy</option>
                    <option value="BUSINESS">Business</option>
                    <option value="FIRST">First</option>
                  </select>
                </div>

                <div className="tb-col-4">
                  <label className="tb-field-label" htmlFor="tb-style-select">
                    Travel Style (Optional)
                  </label>
                  <select
                    id="tb-style-select"
                    value={builder.travelStyle}
                    onChange={(e) =>
                      onUpdateBuilder({
                        travelStyle: e.target.value as TravelStyle | "",
                      })
                    }
                    className="input-tactile tb-select-input"
                  >
                    <option value="">No preference</option>
                    <option value="BUDGET">Budget</option>
                    <option value="STANDARD">Standard</option>
                    <option value="LUXURY">Luxury</option>
                  </select>
                </div>
              </div>

              {hasInvalidDateOrder && (
                <div className="text-xs font-semibold text-accent" role="alert">
                  Return date must be on or after the departure date.
                </div>
              )}

              <div className="tb-builder-footer">
                <div className="flex-1 min-w-0">
                  {!builder.showNote ? (
                    <button
                      type="button"
                      onClick={() => onUpdateBuilder({ showNote: true })}
                      className="tb-note-toggle"
                    >
                      <SparkleIcon className="w-4 h-4" />
                      <span>+ Add a note for Vihaarii AI (optional)</span>
                    </button>
                  ) : (
                    <input
                      type="text"
                      value={builder.note}
                      onChange={(e) =>
                        onUpdateBuilder({ note: e.target.value })
                      }
                      placeholder="e.g., Vegetarian cafes only, near transit"
                      className="input-tactile w-full rounded-xl px-3.5 py-2 text-xs sm:text-sm"
                    />
                  )}
                </div>
                <button
                  type="submit"
                  disabled={!canSubmitBuilder}
                  className="btn-primary btn-sheen btn-arrow-nudge tb-plan-cta"
                >
                  <span>Plan My Trip <span className="arrow-glyph">→</span></span>
                </button>
              </div>
            </form>
          )}
          </div>
        </div>
      </section>

      {/* Curated Starter Trips */}
      <section className="tb-container mt-12">
        <div className="tb-section-heading">
          <div>
            <p className="tb-eyebrow text-teal">Handpicked Blueprints</p>
            <h2 className="tb-h2">Curated Starter Trips</h2>
          </div>
          <button
            type="button"
            onClick={onJumpToActiveStudio}
            className="text-xs font-bold text-accent bg-transparent border-0 p-0 hover:underline"
          >
            Jump to active studio →
          </button>
        </div>

        <div className="tb-starter-grid">
          {CURATED_STARTER_TRIPS.map((trip, idx) => (
            <article
              key={trip.destination}
              style={{ "--i": idx } as CSSProperties}
              className="card-tactile card-hover-lift stagger-item tb-starter-card"
            >
              <div>
                <div className="tb-starter-art art-zoom">
                  <DestinationBannerSvg variant={trip.artwork} />
                  <span className="tb-days-pill font-mono-num">
                    {trip.days} Days
                  </span>
                  <div className="tb-starter-art-title">
                    <h3>{trip.title}</h3>
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {trip.tags.map((tag) => (
                      <span key={tag} className="tb-tag-pill">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-muted">Demo est. budget</span>
                    <span className="font-mono-num font-bold text-sm text-primary">
                      {formatMoney(trip.budgetInr, currency)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="px-4 pb-4">
                <button
                  type="button"
                  onClick={() =>
                    trip.useSample
                      ? onPreviewSampleDelhi()
                      : onOpenStarterTrip(trip.destination, trip.days)
                  }
                  className="tb-open-studio-btn"
                >
                  {trip.useSample
                    ? "Preview Sample AI Plan"
                    : "Open Demo Blueprint"}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Trending Community Gems */}
      <section className="tb-container mt-12">
        <div className="tb-section-heading">
          <div>
            <p className="tb-eyebrow text-accent">Traveler Picks</p>
            <h2 className="tb-h2">Add Community Gems to Your Trip</h2>
          </div>
          <button
            type="button"
            onClick={onGoToCommunity}
            className="text-xs font-bold text-teal bg-transparent border-0 p-0 hover:underline"
          >
            Explore all reviews →
          </button>
        </div>

        <div className="tb-gems-grid">
          {TRENDING_GEMS.map((gem, idx) => (
            <div
              key={gem.name}
              style={{ "--i": idx } as CSSProperties}
              className="card-tactile card-hover-lift stagger-item rounded-2xl p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <span className="text-10 font-mono-num font-bold uppercase text-teal">
                  {gem.category} · {gem.location}
                </span>
                <h4 className="font-bold text-sm text-primary mt-1 mb-0">
                  {gem.name}
                </h4>
                <p className="text-xs text-secondary mt-1 mb-0 leading-relaxed">
                  💡 {gem.tip}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAddGemToActiveTrip(gem)}
                className="tb-gem-btn"
              >
                + Add to {activeDestinationName} Day {activeDayNumber}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
