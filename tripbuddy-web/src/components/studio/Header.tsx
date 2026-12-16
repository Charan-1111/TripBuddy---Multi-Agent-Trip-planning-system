"use client";

import type { CurrencyCode, ThemeMode, Trip, ViewMode } from "./types";
import { MoonIcon, SunIcon, TripBuddyLogoSvg } from "./Artwork";

interface HeaderProps {
  activeView: ViewMode;
  activeTrip: Trip;
  currency: CurrencyCode;
  theme: ThemeMode;
  onSwitchView: (view: ViewMode) => void;
  onToggleCurrency: () => void;
  onToggleTheme: () => void;
  onNewTrip: () => void;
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
            <div className="tb-brand-sub font-mono-num">Travel Studio</div>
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
            title="Toggle Theme"
            aria-label={theme === "light" ? "Switch to Midnight Pine dark mode" : "Switch to Warm Linen light mode"}
          >
            <span className="text-accent flex items-center">
              {theme === "light" ? (
                <SunIcon className="w-4 h-4" />
              ) : (
                <MoonIcon className="w-4 h-4" />
              )}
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
