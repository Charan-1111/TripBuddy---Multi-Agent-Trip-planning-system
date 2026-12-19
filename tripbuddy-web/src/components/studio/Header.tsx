"use client";

import type { ApiStatus, CurrencyCode, ThemeMode, Trip, ViewMode } from "./types";
import { FeedbackIcon, MoonIcon, SunIcon, TripBuddyLogoSvg } from "./Artwork";

interface HeaderProps {
  activeView: ViewMode;
  activeTrip: Trip;
  currency: CurrencyCode;
  theme: ThemeMode;
  apiStatus: ApiStatus;
  onSwitchView: (view: ViewMode) => void;
  onToggleCurrency: () => void;
  onToggleTheme: () => void;
  onNewTrip: () => void;
  onOpenApiInspector: () => void;
  onOpenFeedback: () => void;
}

const API_STATUS_META: Record<ApiStatus, { label: string; dotClass: string }> = {
  ready: { label: "API Ready", dotClass: "tb-dot-ready" },
  live: { label: "Live API", dotClass: "tb-dot-ready" },
  clarification: { label: "Needs Input", dotClass: "tb-dot-sample" },
  incomplete: { label: "Incomplete", dotClass: "tb-dot-sample" },
  sample: { label: "Sample Demo", dotClass: "tb-dot-sample" },
  loading: { label: "Calling API…", dotClass: "tb-dot-loading" },
  error: { label: "API Notice", dotClass: "tb-dot-error" },
};

export function Header({
  activeView,
  activeTrip,
  currency,
  theme,
  apiStatus,
  onSwitchView,
  onToggleCurrency,
  onToggleTheme,
  onNewTrip,
  onOpenApiInspector,
  onOpenFeedback,
}: HeaderProps) {
  const studioBadge = `${activeTrip.destination} · ${activeTrip.days.length}D`;
  const statusMeta = API_STATUS_META[apiStatus];

  const navItems: { id: ViewMode; label: string; badge?: string }[] = [
    { id: "discover", label: "Discover & Plan" },
    { id: "studio", label: "Trip Studio", badge: studioBadge },
    { id: "trips", label: "My Trips" },
    { id: "community", label: "Community" },
  ];

  return (
    <header className="tb-header">
      <div className="tb-header-inner">
        <button
          type="button"
          onClick={() => onSwitchView("discover")}
          className="tb-brand-btn"
          aria-label="TripBuddy Discover & Plan"
        >
          <div className="tb-brand-icon-box">
            <TripBuddyLogoSvg className="w-8 h-8" />
          </div>
          <div>
            <div className="tb-brand-wordmark">
              <span className="wordmark-trip">Trip</span>
              <span className="wordmark-buddy">Buddy</span>
            </div>
            <div className="tb-brand-sub font-mono-num">AI TRAVEL STUDIO</div>
          </div>
        </button>

        <nav className="tb-nav" aria-label="Main Navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSwitchView(item.id)}
              className={`nav-pill ${activeView === item.id ? "is-active" : ""}`}
            >
              <span>{item.label}</span>
              {item.badge && (
                <span className="tb-nav-badge font-mono-num bg-accent-soft">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="tb-header-actions">
          <button
            type="button"
            id="api-status-btn"
            onClick={onOpenApiInspector}
            className="tb-chip-btn font-mono-num"
            title="Open API Inspector & Thread ID"
          >
            <span className={`tb-status-dot ${statusMeta.dotClass}`} />
            <span className="hidden sm:inline">{statusMeta.label}</span>
          </button>

          <button
            type="button"
            id="feedback-btn"
            onClick={onOpenFeedback}
            className="tb-chip-btn"
            title="Share experience feedback"
            aria-label="Share experience feedback"
          >
            <span className="text-accent flex items-center">
              <FeedbackIcon className="w-4 h-4" />
            </span>
            <span className="hidden xl:inline">Feedback</span>
          </button>

          <button
            type="button"
            id="currency-btn"
            onClick={onToggleCurrency}
            className="tb-chip-btn font-mono-num"
            title="Switch Currency"
          >
            {currency === "INR" ? "₹ INR" : "$ USD"}
          </button>

          <button
            type="button"
            id="theme-btn"
            onClick={onToggleTheme}
            className="tb-chip-btn"
            title="Switch Theme"
            aria-label={
              theme === "light"
                ? "Switch to Midnight Pine dark mode"
                : "Switch to Warm Linen light mode"
            }
          >
            <span className="text-accent flex items-center">
              {theme === "light" ? (
                <SunIcon className="w-4 h-4" />
              ) : (
                <MoonIcon className="w-4 h-4" />
              )}
            </span>
            <span className="hidden lg:inline">
              {theme === "dark" ? "Midnight Pine" : "Warm Linen"}
            </span>
          </button>

          <button
            type="button"
            onClick={onNewTrip}
            className="btn-primary tb-new-trip-btn"
          >
            <span>+ New Trip</span>
          </button>
        </div>
      </div>

      {/* Responsive mobile nav bar */}
      <nav className="tb-mobile-nav" aria-label="Mobile Navigation">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSwitchView(item.id)}
            className={`nav-pill ${activeView === item.id ? "is-active" : ""}`}
          >
            <span>{item.label}</span>
            {item.badge && (
              <span className="tb-nav-badge font-mono-num bg-accent-soft">
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>
    </header>
  );
}
