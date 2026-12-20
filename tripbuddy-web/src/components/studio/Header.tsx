"use client";

import type { CurrencyCode, ThemeMode, Trip, ViewMode } from "./types";
import {
  BriefcaseIcon,
  CompassIcon,
  FeedbackIcon,
  IssueBugIcon,
  MapIcon,
  MoonIcon,
  SunIcon,
  TripBuddyLogoSvg,
  UsersIcon,
} from "./Artwork";

interface HeaderProps {
  activeView: ViewMode;
  activeTrip: Trip;
  currency: CurrencyCode;
  theme: ThemeMode;
  onSwitchView: (view: ViewMode) => void;
  onToggleCurrency: () => void;
  onToggleTheme: () => void;
  onNewTrip: () => void;
  onOpenFeedback: () => void;
  onOpenReportIssue: () => void;
}

export function Header({
  activeView,
  activeTrip,
  currency,
  theme,
  onSwitchView,
  onToggleCurrency,
  onToggleTheme,
  onNewTrip,
  onOpenFeedback,
  onOpenReportIssue,
}: HeaderProps) {
  const studioBadge = `${activeTrip.destination} · ${activeTrip.days.length}D`;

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
            id="report-issue-btn"
            onClick={onOpenReportIssue}
            className="tb-chip-btn hidden sm:inline-flex"
            title="Report an issue to GitHub"
            aria-label="Report an issue to GitHub"
          >
            <span className="text-accent flex items-center">
              <IssueBugIcon className="w-4 h-4" />
            </span>
            <span className="hidden xl:inline">Report Issue</span>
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
            <span className="sm:hidden">+ New</span>
            <span className="hidden sm:inline">+ New Trip</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function MobileBottomNav({
  activeView,
  onSwitchView,
}: {
  activeView: ViewMode;
  onSwitchView: (view: ViewMode) => void;
}) {
  const items: { id: ViewMode; label: string; icon: React.ReactNode }[] = [
    { id: "discover", label: "Explore", icon: <CompassIcon className="w-5 h-5" /> },
    { id: "studio", label: "Studio", icon: <MapIcon className="w-5 h-5" /> },
    { id: "trips", label: "My Trips", icon: <BriefcaseIcon className="w-5 h-5" /> },
    { id: "community", label: "Community", icon: <UsersIcon className="w-5 h-5" /> },
  ];

  return (
    <nav className="tb-mobile-bottom-nav" aria-label="Mobile Navigation">
      {items.map((item) => {
        const isActive = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSwitchView(item.id)}
            className={`tb-mnav-btn ${isActive ? "is-active" : ""}`}
            aria-current={isActive ? "page" : undefined}
          >
            <span className="tb-mnav-icon-wrap" aria-hidden="true">
              {item.icon}
            </span>
            <span className="tb-mnav-label">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
