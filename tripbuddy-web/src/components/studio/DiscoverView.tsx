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
  CURATED_STARTER_TRIPS,
  DEPARTURE_CITIES,
  DESTINATION_PRESETS,
  PROMPT_CHIPS,
  TRAVEL_MODES,
  TRENDING_GEMS,
  VIBE_OPTIONS,
  formatMoney,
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
  onChatInputChange: (val: string) => void;
  onSendChat: (overridePrompt?: string) => void;
  chatInputRef: RefObject<HTMLInputElement | null>;
  builderDest: string;
  onBuilderDestChange: (val: string) => void;
  builderDestRef: RefObject<HTMLInputElement | null>;
  builderDepCity: string;
  onBuilderDepCityChange: (val: string) => void;
  builderDuration: number;
  onBuilderDurationChange: (val: number) => void;
  builderMode: Trip["travelerMode"];
  onBuilderModeChange: (val: Trip["travelerMode"]) => void;
  builderVibes: string[];
  onToggleBuilderVibe: (vibe: string) => void;
  showNote: boolean;
  onShowNote: () => void;
  builderNote: string;
  onBuilderNoteChange: (val: string) => void;
  onRunBuildTrip: (override?: {
    destination?: string;
    days?: number;
    depCity?: string;
    mode?: Trip["travelerMode"];
  }) => void;
  onOpenStarterTrip: (destination: string, days: number) => void;
  onAddGemToActiveTrip: (gem: CommunityGem) => void;
  activeDestinationName: string;
  currency: CurrencyCode;
  onGoToCommunity: () => void;
}

export function DiscoverView({
  plannerTab,
  onSwitchPlannerTab,
  chatMessages,
  chatInput,
  onChatInputChange,
  onSendChat,
  chatInputRef,
  builderDest,
  onBuilderDestChange,
  builderDestRef,
  builderDepCity,
  onBuilderDepCityChange,
  builderDuration,
  onBuilderDurationChange,
  builderMode,
  onBuilderModeChange,
  builderVibes,
  onToggleBuilderVibe,
  showNote,
  onShowNote,
  builderNote,
  onBuilderNoteChange,
  onRunBuildTrip,
  onOpenStarterTrip,
  onAddGemToActiveTrip,
  activeDestinationName,
  currency,
  onGoToCommunity,
}: DiscoverViewProps) {
  return (
    <div className="animate-in pb-8">
      {/* Hero */}
      <section className="tb-hero-section">
        <HeroBackdropSvg />
        <div className="tb-hero-container">
          <div style={{ maxWidth: 672 }}>
            <span className="tb-hero-badge">
              <TripBuddyLogoSvg className="w-4 h-4" />
              <span>
                <strong style={{ color: "#FFFFFF" }}>Trip</strong>
                <strong style={{ color: "#F48361" }}>Buddy</strong> · Visual Travel Studio
              </span>
            </span>
            <h1 className="tb-hero-title">Plan journeys worth remembering.</h1>
            <p className="tb-hero-subtitle">
              Chat naturally with TripBuddy AI or dial in your trip visually. We assemble real flights, boutique stays, an interactive route map, and group splits in seconds.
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
              {plannerTab === "chat" ? (
                <span className="hidden sm:inline-flex items-center gap-1.5 text-11 font-medium text-secondary">
                  <span className="tb-emerald-dot" />
                  AI Travel Concierge · Flights, Stays &amp; Day-by-Day
                </span>
              ) : (
                <span className="hidden sm:inline-flex items-center gap-1.5 text-11 font-medium text-secondary">
                  Synced with Ask TripBuddy AI
                </span>
              )}
            </div>
          </div>

          {plannerTab === "chat" ? (
            <div className="tb-planner-body">
              <div id="tb-chat-thread" className="tb-chat-thread">
                {chatMessages.map((msg, idx) => (
                  <div
                    key={msg.id}
                    className={`tb-chat-row ${msg.role === "user" ? "is-user" : ""}`}
                  >
                    {msg.role === "ai" && (
                      <div className="tb-chat-avatar">
                        <TripBuddyLogoSvg className="w-6 h-6" />
                      </div>
                    )}
                    <div className={msg.role === "ai" ? "flex-1 space-y-3" : ""}>
                      <div
                        className={`tb-chat-bubble ${msg.role === "user" ? "is-user" : ""}`}
                      >
                        {idx === 0 && msg.role === "ai" ? (
                          <>
                            Hi! I’m <strong>TripBuddy AI</strong>. Tell me where you’d like to go, for how many days, and who’s coming—I’ll draft your flights, boutique stay, and daily route. You can also refine it across messages!
                          </>
                        ) : (
                          msg.text
                        )}
                      </div>

                      {msg.suggestedTrip && (
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              onRunBuildTrip({
                                destination: msg.suggestedTrip!.destination,
                                days: msg.suggestedTrip!.days,
                                depCity: msg.suggestedTrip!.depCity,
                                mode: msg.suggestedTrip!.mode,
                              })
                            }
                            className="btn-primary px-4 py-2 rounded-xl text-xs"
                          >
                            Open {msg.suggestedTrip.destination} ({msg.suggestedTrip.days}D) in Trip Studio →
                          </button>
                        </div>
                      )}

                      {idx === 0 && chatMessages.length === 1 && (
                        <div className="tb-prompt-chips">
                          {PROMPT_CHIPS.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => onSendChat(chip)}
                              className="tb-prompt-chip"
                            >
                              “{chip}”
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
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
                  onChange={(e) => onChatInputChange(e.target.value)}
                  placeholder="Describe your dream trip... e.g., 4 days in Goa from Mumbai for 4 friends who love beaches & food"
                  className="input-tactile tb-chat-input"
                />
                <button type="submit" className="btn-primary tb-chat-send">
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
                  <label className="tb-field-label" htmlFor="tb-dep-city">
                    Departure City
                  </label>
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
                </div>

                <div className="tb-col-2">
                  <span className="tb-field-label">Duration</span>
                  <div className="input-tactile tb-stepper">
                    <button
                      type="button"
                      onClick={() => onBuilderDurationChange(Math.max(2, builderDuration - 1))}
                      className="tb-stepper-btn"
                      aria-label="Decrease days"
                    >
                      −
                    </button>
                    <span className="text-sm font-mono-num font-bold">{builderDuration}D</span>
                    <button
                      type="button"
                      onClick={() => onBuilderDurationChange(Math.min(10, builderDuration + 1))}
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

              <div>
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
                      placeholder="e.g., Include sunset cruise & boutique cafes"
                      className="input-tactile w-full rounded-xl px-3.5 py-2 text-xs"
                    />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onRunBuildTrip()}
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
            <p className="tb-eyebrow text-accent">Handpicked Routes</p>
            <h2 className="tb-h2">Curated Starter Trips</h2>
          </div>
        </div>

        <div className="tb-starter-grid">
          {CURATED_STARTER_TRIPS.map((trip) => (
            <article key={trip.destination} className="card-tactile tb-starter-card">
              <div>
                <div className="tb-starter-art">
                  <DestinationBannerSvg variant={trip.artwork} />
                  <span className="tb-days-pill font-mono-num">{trip.days} Days</span>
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
                    <span className="text-muted">Est. Budget</span>
                    <span className="font-mono-num font-bold text-sm text-primary">
                      {formatMoney(trip.budgetInr, currency)}
                    </span>
                  </div>
                </div>
              </div>
              <div className="px-4 pb-4">
                <button
                  type="button"
                  onClick={() => onOpenStarterTrip(trip.destination, trip.days)}
                  className="tb-open-studio-btn"
                >
                  Open in Trip Studio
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
            <p className="tb-eyebrow text-teal">Traveler Favorites</p>
            <h2 className="tb-h2">Trending Community Gems</h2>
          </div>
          <button
            type="button"
            onClick={onGoToCommunity}
            className="text-xs font-bold text-accent bg-transparent border-0 p-0 hover:underline"
          >
            View Community →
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
                  {gem.tip}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onAddGemToActiveTrip(gem)}
                className="tb-gem-btn"
              >
                + Add to Active Trip ({activeDestinationName})
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
