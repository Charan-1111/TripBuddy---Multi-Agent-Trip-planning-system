"use client";

import type { RefObject } from "react";
import type {
  ChatMessage,
  CommunityGem,
  CurrencyCode,
  PlannerTab,
  Trip,
} from "./types";
import {
  CHAT_STARTERS,
  CURATED_STARTER_TRIPS,
  DEPARTURE_CITIES,
  DESTINATION_PRESETS,
  TRAVEL_MODES,
  TRENDING_GEMS,
  VIBE_OPTIONS,
  formatMoney,
  getCoordinatesForCity,
} from "./data";
import {
  CheckIcon,
  DestinationBannerSvg,
  HeroBackdropSvg,
  PinIcon,
  PlaneIcon,
  SparkleIcon,
  TripBuddyLogoSvg,
} from "./Artwork";

interface DiscoverViewProps {
  plannerTab: PlannerTab;
  onSwitchPlannerTab: (tab: PlannerTab) => void;
  chatMessages: ChatMessage[];
  chatInput: string;
  chatLoading: boolean;
  onChatInputChange: (val: string) => void;
  onSendChat: (overridePrompt?: string) => void;
  onClearChat: () => void;
  chatInputRef: RefObject<HTMLInputElement | null>;
  builderDest: string;
  onBuilderDestChange: (val: string) => void;
  builderDestRef: RefObject<HTMLInputElement | null>;
  builderDepCity: string;
  onBuilderDepCityChange: (val: string) => void;
  customLat: number | null;
  customLon: number | null;
  onUseBrowserLocation: () => void;
  builderDuration: number;
  onBuilderDurationChange: (val: number) => void;
  builderMode: Trip["travelerMode"];
  onBuilderModeChange: (val: Trip["travelerMode"]) => void;
  builderBudget: string;
  onBuilderBudgetChange: (val: string) => void;
  builderVibes: string[];
  onToggleBuilderVibe: (vibe: string) => void;
  showNote: boolean;
  onShowNote: () => void;
  builderNote: string;
  onBuilderNoteChange: (val: string) => void;
  onRunBuildTrip: () => void;
  onPreviewSampleDelhi: () => void;
  onOpenStarterTrip: (destination: string, days: number) => void;
  onOpenTripById: (tripId: string) => void;
  onJumpToActiveStudio: () => void;
  onAddGemToActiveTrip: (gem: CommunityGem) => void;
  activeDestinationName: string;
  activeDayNumber: number;
  currency: CurrencyCode;
  onGoToCommunity: () => void;
}

export function DiscoverView({
  plannerTab,
  onSwitchPlannerTab,
  chatMessages,
  chatInput,
  chatLoading,
  onChatInputChange,
  onSendChat,
  onClearChat,
  chatInputRef,
  builderDest,
  onBuilderDestChange,
  builderDestRef,
  builderDepCity,
  onBuilderDepCityChange,
  customLat,
  customLon,
  onUseBrowserLocation,
  builderDuration,
  onBuilderDurationChange,
  builderMode,
  onBuilderModeChange,
  builderBudget,
  onBuilderBudgetChange,
  builderVibes,
  onToggleBuilderVibe,
  showNote,
  onShowNote,
  builderNote,
  onBuilderNoteChange,
  onRunBuildTrip,
  onPreviewSampleDelhi,
  onOpenStarterTrip,
  onOpenTripById,
  onJumpToActiveStudio,
  onAddGemToActiveTrip,
  activeDestinationName,
  activeDayNumber,
  currency,
  onGoToCommunity,
}: DiscoverViewProps) {
  const coords = getCoordinatesForCity(builderDepCity, customLat, customLon);

  return (
    <div className="animate-in pb-8">
      {/* Hero */}
      <section className="tb-hero-section">
        <HeroBackdropSvg />
        <div className="tb-hero-container tb-hero-centered">
          <div className="tb-hero-inner-centered">
            <span className="tb-hero-badge">
              <span className="tb-hero-badge-dot" />
              <span>TripBuddy Multi-Agent Travel Studio</span>
            </span>
            <h1 className="tb-hero-title">
              Craft journeys that feel like{" "}
              <span style={{ color: "#F48361" }}>postcards</span>, not
              spreadsheets.
            </h1>
            <p className="tb-hero-subtitle">
              Ask TripBuddy AI in plain language or shape every detail visually —
              flights, curated stays, interactive route maps, group consensus,
              and Splitwise settlements.
            </p>
          </div>
        </div>
      </section>

      {/* Overlapping Planner Card */}
      <section className="tb-planner-wrap" id="planner">
        <div className="card-tactile tb-planner-card">
          <div className="tb-planner-header">
            <div className="tb-planner-tab-group">
              <button
                type="button"
                onClick={() => onSwitchPlannerTab("chat")}
                className={`tb-planner-tab-btn ${plannerTab === "chat" ? "is-active" : ""}`}
              >
                <span className="text-accent flex items-center">
                  <SparkleIcon className="w-4 h-4" />
                </span>
                <span>Ask TripBuddy AI</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchPlannerTab("builder")}
                className={`tb-planner-tab-btn ${plannerTab === "builder" ? "is-active" : ""}`}
              >
                <span className="text-teal flex items-center">
                  <PinIcon className="w-4 h-4" />
                </span>
                <span>Visual Trip Builder</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              {plannerTab === "chat" && chatMessages.length > 0 && (
                <button
                  type="button"
                  onClick={onClearChat}
                  className="text-11 font-bold text-muted bg-transparent border-0 p-0 hover:text-accent transition"
                >
                  Reset Chat
                </button>
              )}
              <button
                type="button"
                onClick={onPreviewSampleDelhi}
                className="text-11 font-mono-num font-bold text-teal bg-transparent border-0 p-0 hover:underline"
              >
                Preview 7-Day Delhi Sample ↗
              </button>
            </div>
          </div>

          {plannerTab === "chat" ? (
            <div className="tb-planner-body">
              <div id="tb-chat-thread" className="tb-chat-thread">
                {/* Welcome Message */}
                <div className="tb-chat-row">
                  <div className="tb-chat-avatar">
                    <TripBuddyLogoSvg className="w-6 h-6" />
                  </div>
                  <div className="flex-1 space-y-3">
                    <div className="tb-chat-bubble">
                      Hey traveler! Tell me where you want to go, for how many
                      days, and your budget. I will query our live multi-agent
                      backend and assemble your flights, curated stays, and
                      day-by-day route map.
                    </div>

                    <div className="tb-prompt-chips">
                      {CHAT_STARTERS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => onSendChat(chip)}
                          disabled={chatLoading}
                          className="tb-prompt-chip"
                        >
                          ✦ {chip}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Conversation History */}
                {chatMessages.map((msg) =>
                  msg.role === "user" ? (
                    <div key={msg.id} className="tb-chat-row is-user">
                      <div className="tb-chat-bubble is-user">{msg.text}</div>
                    </div>
                  ) : (
                    <div key={msg.id} className="tb-chat-row">
                      <div className="tb-chat-avatar">
                        <TripBuddyLogoSvg className="w-6 h-6" />
                      </div>
                      <div className="flex-1 space-y-2.5" style={{ maxWidth: 672 }}>
                        <div className="tb-chat-bubble">{msg.text}</div>

                        {msg.draft && (
                          <div className="tb-chat-draft-card">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5 text-11 font-semibold">
                                <span className="px-2.5 py-1 rounded-full btn-primary">
                                  {msg.draft.destination}
                                </span>
                                <span className="px-2.5 py-1 rounded-full bg-subtle border border-warm font-mono-num text-primary">
                                  {msg.draft.duration} Days
                                </span>
                                <span className="px-2.5 py-1 rounded-full bg-teal-soft">
                                  {msg.draft.mode}
                                </span>
                              </div>
                              <div className="text-right">
                                <div className="text-10 font-mono-num uppercase text-muted">
                                  Est. Cost
                                </div>
                                <div className="font-mono-num font-bold text-sm text-accent">
                                  {formatMoney(msg.draft.estInr, currency)}
                                </div>
                              </div>
                            </div>

                            {msg.draft.recs.length > 0 && (
                              <div className="text-11 text-secondary space-y-1">
                                {msg.draft.recs.map((rec, i) => (
                                  <div key={i}>💡 {rec}</div>
                                ))}
                              </div>
                            )}

                            <div className="pt-2 border-t border-warm flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onOpenTripById(msg.draft!.tripId)}
                                className="btn-primary px-4 py-2 rounded-xl text-xs"
                              >
                                Open in Trip Studio →
                              </button>
                              <button
                                type="button"
                                onClick={() => onSwitchPlannerTab("builder")}
                                className="px-4 py-2 rounded-xl bg-surface border border-warm hover:border-strong text-xs font-bold text-primary transition"
                              >
                                Edit in Visual Builder
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ),
                )}

                {chatLoading && (
                  <div className="tb-chat-row animate-in">
                    <div className="tb-chat-avatar">
                      <span className="tb-ping-dot" />
                    </div>
                    <div className="tb-chat-bubble font-mono-num text-xs text-secondary">
                      TripBuddy Multi-Agent API is planning your trip...
                    </div>
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSendChat();
                }}
                className="tb-chat-form"
              >
                <input
                  id="tb-chat-input"
                  ref={chatInputRef}
                  type="text"
                  value={chatInput}
                  disabled={chatLoading}
                  onChange={(e) => onChatInputChange(e.target.value)}
                  placeholder="Ask TripBuddy AI... e.g., Plan a trip to Delhi for 7 days for 2 people under the budget of 20000"
                  className="input-tactile tb-chat-input"
                />
                <button
                  type="submit"
                  disabled={chatLoading}
                  className="btn-primary tb-chat-send"
                >
                  <span>Send</span>
                  <PlaneIcon className="w-4 h-4" />
                </button>
              </form>
            </div>
          ) : (
            <div className="tb-planner-body space-y-5">
              <div className="tb-builder-grid">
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
                      value={builderDest}
                      onChange={(e) => onBuilderDestChange(e.target.value)}
                      placeholder="Where to?"
                      className="input-tactile tb-dest-input"
                    />
                  </div>
                  <div className="tb-preset-pills">
                    {DESTINATION_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => onBuilderDestChange(preset)}
                        className={`tb-preset-pill ${builderDest.toLowerCase() === preset.toLowerCase() ? "is-active" : ""}`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="tb-col-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      className="tb-field-label"
                      htmlFor="tb-dep-city"
                      style={{ marginBottom: 0 }}
                    >
                      Departure City
                    </label>
                    <button
                      type="button"
                      onClick={onUseBrowserLocation}
                      className="text-10 font-bold text-teal bg-transparent border-0 p-0 hover:underline"
                      title="Use Browser GPS"
                    >
                      📍 Use GPS
                    </button>
                  </div>
                  <select
                    id="tb-dep-city"
                    value={builderDepCity}
                    onChange={(e) => onBuilderDepCityChange(e.target.value)}
                    className="input-tactile tb-select-input"
                  >
                    {DEPARTURE_CITIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <div className="text-10 font-mono-num text-muted mt-1">
                    Coords: {coords.latitude}, {coords.longitude}
                  </div>
                </div>

                <div className="tb-col-2">
                  <span className="tb-field-label">Duration</span>
                  <div className="input-tactile tb-stepper">
                    <button
                      type="button"
                      onClick={() =>
                        onBuilderDurationChange(Math.max(1, builderDuration - 1))
                      }
                      className="tb-stepper-btn"
                      aria-label="Decrease days"
                    >
                      −
                    </button>
                    <span className="text-sm font-mono-num font-bold">
                      {builderDuration}D
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onBuilderDurationChange(Math.min(14, builderDuration + 1))
                      }
                      className="tb-stepper-btn"
                      aria-label="Increase days"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="tb-col-3">
                  <span className="tb-field-label">Travelers</span>
                  <div className="tb-mode-grid">
                    {TRAVEL_MODES.map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onBuilderModeChange(mode)}
                        className={`tb-mode-btn ${builderMode === mode ? "is-active" : ""}`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Budget + Trip Vibes Row */}
              <div className="tb-builder-grid" style={{ alignItems: "start" }}>
                <div className="tb-col-4">
                  <label className="tb-field-label" htmlFor="tb-budget-input">
                    Budget (Optional)
                  </label>
                  <div className="tb-dest-input-wrap">
                    <span className="tb-budget-prefix font-mono-num font-bold text-sm text-muted">
                      {currency === "USD" ? "$" : "₹"}
                    </span>
                    <input
                      id="tb-budget-input"
                      type="number"
                      min={0}
                      value={builderBudget}
                      onChange={(e) => onBuilderBudgetChange(e.target.value)}
                      placeholder="e.g., 20000"
                      className="input-tactile tb-budget-input font-mono-num"
                    />
                  </div>
                  <div className="tb-preset-pills">
                    <button
                      type="button"
                      onClick={() => onBuilderBudgetChange("20000")}
                      className={`tb-preset-pill font-mono-num ${builderBudget === "20000" ? "is-active" : ""}`}
                    >
                      ₹20k
                    </button>
                    <button
                      type="button"
                      onClick={() => onBuilderBudgetChange("50000")}
                      className={`tb-preset-pill font-mono-num ${builderBudget === "50000" ? "is-active" : ""}`}
                    >
                      ₹50k
                    </button>
                    <button
                      type="button"
                      onClick={() => onBuilderBudgetChange("")}
                      className={`tb-preset-pill ${builderBudget === "" ? "is-active" : ""}`}
                    >
                      Flexible
                    </button>
                  </div>
                </div>

                <div className="tb-col-8">
                  <span className="tb-field-label" style={{ marginBottom: 8 }}>
                    Trip Vibes
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {VIBE_OPTIONS.map((vibe) => {
                      const selected = builderVibes.includes(vibe);
                      return (
                        <button
                          key={vibe}
                          type="button"
                          onClick={() => onToggleBuilderVibe(vibe)}
                          className={`tb-vibe-pill ${selected ? "is-active" : ""}`}
                        >
                          {selected && <CheckIcon className="w-3.5 h-3.5" />}
                          <span>{vibe}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="tb-builder-footer">
                <div className="flex-1">
                  {!showNote ? (
                    <button
                      type="button"
                      onClick={onShowNote}
                      className="tb-note-toggle"
                    >
                      <SparkleIcon className="w-4 h-4" />
                      <span>+ Add a note for TripBuddy AI (optional)</span>
                    </button>
                  ) : (
                    <input
                      type="text"
                      value={builderNote}
                      onChange={(e) => onBuilderNoteChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          onRunBuildTrip();
                        }
                      }}
                      placeholder="e.g., Vegetarian cafes only, near the metro"
                      className="input-tactile w-full rounded-xl px-3.5 py-2 text-xs sm:text-sm"
                    />
                  )}
                </div>
                <button
                  type="button"
                  onClick={onRunBuildTrip}
                  className="btn-primary tb-plan-cta"
                >
                  <span>Plan My Trip →</span>
                </button>
              </div>
            </div>
          )}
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
          {CURATED_STARTER_TRIPS.map((trip) => (
            <article key={trip.destination} className="card-tactile tb-starter-card">
              <div>
                <div className="tb-starter-art">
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
                    <span className="text-muted">Est. budget</span>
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
                    : "Open in Trip Studio"}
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
          {TRENDING_GEMS.map((gem) => (
            <div
              key={gem.name}
              className="card-tactile rounded-2xl p-4 flex flex-col justify-between gap-3"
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
