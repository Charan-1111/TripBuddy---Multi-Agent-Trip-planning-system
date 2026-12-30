"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type {
  AccountUserProfile,
  CurrencyCode,
  ThemeMode,
  Trip,
  ViewMode,
} from "./types";
import { getCurrencyConfig } from "./data";
import { getInitials } from "./AccountView";
import {
  BriefcaseIcon,
  CompassIcon,
  FeedbackIcon,
  IssueBugIcon,
  MapIcon,
  MoonIcon,
  SunIcon,
  TripBuddyLogoSvg,
  UserIcon,
  UsersIcon,
} from "./Artwork";

interface HeaderProps {
  activeView: ViewMode;
  activeTrip: Trip;
  currency: CurrencyCode;
  theme: ThemeMode;
  accountProfile: AccountUserProfile;
  authMode?: boolean;
  onSwitchView: (view: ViewMode) => void;
  onOpenAuth?: () => void;
  onOpenCurrencyModal: () => void;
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
  accountProfile,
  authMode = false,
  onSwitchView,
  onOpenAuth,
  onOpenCurrencyModal,
  onToggleTheme,
  onNewTrip,
  onOpenFeedback,
  onOpenReportIssue,
}: HeaderProps) {
  const studioBadge =
    activeTrip.days.length > 0
      ? `${activeTrip.destination} · ${activeTrip.days.length}D`
      : `${activeTrip.destination} · Draft`;
  const currencyConfig = getCurrencyConfig(currency);
  const firstName = accountProfile.name.trim().split(/\s+/)[0] || "Account";
  const navRef = useRef<HTMLElement | null>(null);
  const pillRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasInitializedSliderRef = useRef(false);
  const [sliderStyle, setSliderStyle] = useState<{
    left: number;
    width: number;
    visible: boolean;
    ready: boolean;
  }>({ left: 0, width: 0, visible: false, ready: false });

  const syncSlider = useCallback(() => {
    const activeBtn = pillRefs.current[activeView];
    if (!activeBtn || activeBtn.offsetWidth === 0) {
      setSliderStyle((prev) =>
        prev.visible ? { ...prev, visible: false } : prev,
      );
      return;
    }
    const isAlreadyInitialized = hasInitializedSliderRef.current;
    setSliderStyle({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      visible: true,
      ready: isAlreadyInitialized,
    });
    if (!isAlreadyInitialized) {
      hasInitializedSliderRef.current = true;
      requestAnimationFrame(() => {
        setSliderStyle((prev) =>
          prev.ready ? prev : { ...prev, ready: true },
        );
      });
    }
  }, [activeView]);

  useLayoutEffect(() => {
    syncSlider();
  }, [syncSlider, studioBadge]);

  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl || typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", syncSlider);
      return () => window.removeEventListener("resize", syncSlider);
    }
    const ro = new ResizeObserver(syncSlider);
    ro.observe(navEl);
    return () => ro.disconnect();
  }, [syncSlider]);

  const navItems: { id: ViewMode; label: string; badge?: string }[] = [
    { id: "discover", label: "Discover & Plan" },
    { id: "studio", label: "Trip Studio", badge: studioBadge },
    { id: "trips", label: "My Trips" },
    { id: "community", label: "Community" },
  ];

  return (
    <header className={`tb-header${authMode ? " is-auth-mode" : ""}`}>
      <div className="tb-header-inner">
        <button
          type="button"
          onClick={() => onSwitchView("discover")}
          className="tb-brand-btn logo-wrap"
          aria-label="Vihaarii Discover & Plan"
        >
          <div className="tb-brand-icon-box">
            <TripBuddyLogoSvg className="w-7 h-7 sm:w-8 sm:h-8" planeMotion="hover" />
          </div>
          <div>
            <div className="tb-brand-wordmark">
              <span className="wordmark-trip">Vihaa</span>
              <span className="wordmark-buddy italic font-medium">rii</span>
            </div>
            <div className="tb-brand-sub font-mono-num">Travel Studio</div>
          </div>
        </button>

        {!authMode && (
          <nav ref={navRef} className="tb-nav" aria-label="Main Navigation">
            <div
              aria-hidden="true"
              className={`tb-nav-slider ${sliderStyle.ready ? "is-ready" : ""}`}
              style={{
                width: sliderStyle.width,
                transform: `translate3d(${sliderStyle.left}px, 0, 0)`,
                opacity: sliderStyle.visible ? 1 : 0,
              }}
            />
            {navItems.map((item) => (
              <button
                key={item.id}
                ref={(el) => {
                  pillRefs.current[item.id] = el;
                }}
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
        )}

        <div className="tb-header-actions">
          {authMode && (
            <button
              type="button"
              id="hdr-auth-back-btn"
              onClick={() => onSwitchView("discover")}
              className="tb-chip-btn"
            >
              <span>← Back to Explore</span>
            </button>
          )}

          {!authMode && (
            <>
              <button
                type="button"
                id="feedback-btn"
                onClick={onOpenFeedback}
                className="tb-chip-btn hidden sm:inline-flex"
                title="Share experience feedback"
                aria-label="Share experience feedback"
              >
                <span className="text-accent flex items-center">
                  <FeedbackIcon className="w-4 h-4" />
                </span>
                <span className="hidden 2xl:inline">Feedback</span>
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
                <span className="hidden 2xl:inline">Report Issue</span>
              </button>
            </>
          )}

          <button
            type="button"
            id="currency-btn"
            onClick={onOpenCurrencyModal}
            className="tb-chip-btn font-mono-num"
            title="Select Display Currency"
            aria-label={`Select display currency (current: ${currencyConfig.code})`}
          >
            <span>{currencyConfig.flag}</span>
            <span>{currencyConfig.code}</span>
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
            <span className="hidden 2xl:inline">
              {theme === "dark" ? "Midnight Pine" : "Warm Linen"}
            </span>
          </button>

          {!authMode && (
            <>
              <button
                type="button"
                id="account-btn"
                onClick={() => {
                  if (!accountProfile.authenticated && onOpenAuth) {
                    onOpenAuth();
                  } else {
                    onSwitchView("account");
                  }
                }}
                className={`tb-account-btn hidden md:inline-flex chip-press ${
                  activeView === "account" ? "is-active" : ""
                }`}
                title={
                  accountProfile.authenticated
                    ? `Account: ${accountProfile.name}`
                    : "Sign In & Account Settings"
                }
                aria-label="Open Account & Profile"
                aria-current={activeView === "account" ? "page" : undefined}
              >
                <span className="tb-header-avatar-badge font-mono-num" aria-hidden="true">
                  {accountProfile.authenticated ? (
                    getInitials(accountProfile.name || accountProfile.email)
                  ) : (
                    <UserIcon className="w-3.5 h-3.5" />
                  )}
                </span>
                <span className="hidden xl:inline">
                  {accountProfile.authenticated ? firstName : "Sign In"}
                </span>
              </button>

              <button
                type="button"
                onClick={onNewTrip}
                className="btn-primary btn-sheen tb-new-trip-btn"
              >
                <span className="sm:hidden">+ New</span>
                <span className="hidden sm:inline">+ New Trip</span>
              </button>
            </>
          )}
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
    { id: "account", label: "Account", icon: <UserIcon className="w-5 h-5" /> },
  ];

  const activeIndex = Math.max(
    0,
    items.findIndex((i) => i.id === activeView),
  );

  return (
    <nav className="tb-mobile-bottom-nav" aria-label="Mobile Navigation">
      <div
        aria-hidden="true"
        className="tb-mobile-nav-slider"
        style={{ transform: `translate3d(${activeIndex * 100}%, 0, 0)` }}
      >
        <span className="tb-mobile-nav-slider-bar" />
      </div>
      {items.map((item) => {
        const isActive = activeView === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSwitchView(item.id)}
            className={`tb-mnav-btn chip-press ${isActive ? "is-active" : ""}`}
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
