"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import type {
  AccountUserProfile,
  CurrencyCode,
  ThemeMode,
  Trip,
} from "./types";
import { computeTripTotals, formatMoney, getCurrencyConfig } from "./data";
import { VerticalSectionTabs } from "./VerticalSectionTabs";
import {
  CheckIcon,
  FeedbackIcon,
  IssueBugIcon,
  MoonIcon,
  SunIcon,
  UserIcon,
} from "./Artwork";

type AccountTab = "profile" | "preferences" | "passport";

interface AccountViewProps {
  profile: AccountUserProfile;
  trips: Trip[];
  currency: CurrencyCode;
  theme: ThemeMode;
  onOpenCurrencyModal: () => void;
  onToggleTheme: () => void;
  onOpenTrip: (tripId: string) => void;
  onOpenFeedback: () => void;
  onOpenReportIssue: () => void;
  onProfileRefresh: () => Promise<void>;
}

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "TB";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function AccountView({
  profile,
  trips,
  currency,
  theme,
  onOpenCurrencyModal,
  onToggleTheme,
  onOpenTrip,
  onOpenFeedback,
  onOpenReportIssue,
  onProfileRefresh,
}: AccountViewProps) {
  const [activeTab, setActiveTab] = useState<AccountTab>("profile");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState("");
  const [authSuccess, setAuthSuccess] = useState(false);

  const currencyCfg = getCurrencyConfig(currency);
  const upcomingTrips = trips.filter((t) => t.status === "upcoming");
  const pastTrips = trips.filter((t) => t.status === "past");
  const totalEstimatedInr = trips.reduce(
    (sum, trip) => sum + computeTripTotals(trip).grandTotalInr,
    0,
  );

  const prefs = profile.travelPreferences;
  const dnaTags: string[] = [
    ...(prefs?.interests ?? []),
    ...(prefs?.dietary_preference ? [prefs.dietary_preference] : []),
    ...(prefs?.sightseeing_pace ? [prefs.sightseeing_pace] : []),
    ...(prefs?.stay_type ? [prefs.stay_type] : []),
    ...(prefs?.usual_travel_group ? [prefs.usual_travel_group] : []),
  ];

  async function handleQuickSignIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setAuthNotice("Enter both your email address and password.");
      setAuthSuccess(false);
      return;
    }

    setAuthBusy(true);
    setAuthNotice("");
    setAuthSuccess(false);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        message?: string;
      };
      if (!response.ok) {
        throw new Error(payload.message || "Unable to sign in right now.");
      }

      await onProfileRefresh();
      setPassword("");
      setAuthSuccess(true);
      setAuthNotice("Signed in. Connected your TripBuddy profile.");
    } catch (err) {
      setAuthSuccess(false);
      setAuthNotice(
        err instanceof Error ? err.message : "Unable to sign in right now.",
      );
    } finally {
      setAuthBusy(false);
    }
  }

  return (
    <div className="tb-container py-8 space-y-6">
      {/* Header Banner */}
      <section className="card-tactile rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="tb-account-avatar font-mono-num shrink-0">
              {profile.authenticated ? (
                getInitials(profile.name || profile.email)
              ) : (
                <UserIcon className="w-6 h-6" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="tb-eyebrow text-accent m-0">
                  {profile.authenticated ? "Connected Account" : "Guest Workspace"}
                </p>
                <span
                  className={`px-2 py-0.5 rounded-full text-10 font-mono-num font-bold ${
                    profile.authenticated
                      ? "bg-teal-soft text-teal"
                      : "bg-subtle text-secondary border border-warm"
                  }`}
                >
                  {profile.authenticated ? "Signed In" : "Local Storage"}
                </span>
              </div>
              <h1 className="tb-h1-page truncate mt-1">
                {profile.authenticated
                  ? profile.name || "TripBuddy Explorer"
                  : "Traveler Account"}
              </h1>
              <p className="text-xs sm:text-sm text-secondary m-0 mt-1 truncate">
                {profile.authenticated
                  ? profile.email || "Authenticated via TripBuddy Accounts"
                  : "Sign in to sync your Travel DNA and manage account security."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {profile.authenticated ? (
              <Link
                href="/account-settings"
                className="btn-primary px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2"
              >
                Open Account Settings &amp; Security
              </Link>
            ) : (
              <Link
                href="/signup"
                className="btn-primary px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2"
              >
                Create Account
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Main Content with Vertical Section Tabs */}
      <VerticalSectionTabs<AccountTab>
        ariaLabel="Account sections"
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        tabs={[
          {
            id: "profile",
            label: "Profile & Travel DNA",
            subtitle: profile.authenticated ? "Connected profile" : "Sign in or register",
            icon: <UserIcon className="w-4 h-4" />,
          },
          {
            id: "preferences",
            label: "Display & Support",
            subtitle: `${currencyCfg.symbol} ${currencyCfg.code} · ${theme === "dark" ? "Dark" : "Light"}`,
            icon:
              theme === "dark" ? (
                <MoonIcon className="w-4 h-4" />
              ) : (
                <SunIcon className="w-4 h-4" />
              ),
          },
          {
            id: "passport",
            label: "Trip Passport",
            subtitle: `${trips.length} saved trips`,
            icon: <CheckIcon className="w-4 h-4" />,
          },
        ]}
      >
        {activeTab === "profile" && (
          <div className="space-y-5">
              {profile.authenticated ? (
                <div className="card-tactile rounded-3xl p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-warm">
                    <div>
                      <h2 className="font-serif-display font-bold text-xl m-0">
                        Account Profile &amp; Travel DNA
                      </h2>
                      <p className="text-xs text-secondary m-0 mt-1">
                        Synced from your TripBuddy account session.
                      </p>
                    </div>
                    <Link
                      href="/account-settings"
                      className="px-3.5 py-2 rounded-xl bg-subtle border border-warm hover:border-strong text-xs font-bold text-primary transition"
                    >
                      Manage Security &rarr;
                    </Link>
                  </div>

                  <div className="tb-two-col">
                    <div className="p-4 rounded-2xl bg-subtle/60 border border-warm space-y-1">
                      <span className="text-10 font-mono-num uppercase tracking-wider text-muted block">
                        Traveler Name
                      </span>
                      <strong className="text-sm text-primary block">
                        {profile.name || "Not set"}
                      </strong>
                    </div>
                    <div className="p-4 rounded-2xl bg-subtle/60 border border-warm space-y-1">
                      <span className="text-10 font-mono-num uppercase tracking-wider text-muted block">
                        Primary Email
                      </span>
                      <strong className="text-sm text-primary block truncate">
                        {profile.email || "Connected"}
                      </strong>
                    </div>
                  </div>

                  {profile.mobileNumber && (
                    <div className="p-4 rounded-2xl bg-subtle/60 border border-warm space-y-1">
                      <span className="text-10 font-mono-num uppercase tracking-wider text-muted block">
                        Mobile Number
                      </span>
                      <strong className="text-sm text-primary font-mono-num block">
                        {profile.mobileNumber}
                      </strong>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-primary">
                        Saved Travel DNA Preferences
                      </span>
                      <Link
                        href="/account-settings"
                        className="text-xs font-bold text-accent hover:underline"
                      >
                        Edit in Settings
                      </Link>
                    </div>
                    {dnaTags.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {dnaTags.map((tag) => (
                          <span
                            key={tag}
                            className="px-3 py-1 rounded-full bg-teal-soft text-teal text-xs font-bold"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted m-0">
                        Customize your interests, sightseeing pace, and dietary preferences inside{" "}
                        <Link
                          href="/account-settings"
                          className="text-accent font-bold hover:underline"
                        >
                          Account Settings
                        </Link>
                        .
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="card-tactile rounded-3xl p-5 sm:p-6 space-y-5">
                  <div className="pb-4 border-b border-warm">
                    <h2 className="font-serif-display font-bold text-xl m-0">
                      Sign In to Your TripBuddy Account
                    </h2>
                    <p className="text-xs sm:text-sm text-secondary m-0 mt-1">
                      Your trips and AI conversations stay preserved in this browser. Sign in to connect your Travel DNA profile and security settings.
                    </p>
                  </div>

                  <form onSubmit={handleQuickSignIn} className="space-y-3.5" style={{ maxWidth: 460 }}>
                    <div>
                      <label htmlFor="tb-signin-email" className="block text-xs font-bold mb-1">
                        Email Address
                      </label>
                      <input
                        id="tb-signin-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label htmlFor="tb-signin-password" className="block text-xs font-bold">
                          Password
                        </label>
                        <Link
                          href="/password-reset"
                          className="text-xs font-bold text-accent hover:underline"
                        >
                          Forgot password?
                        </Link>
                      </div>
                      <input
                        id="tb-signin-password"
                        type="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    {authNotice && (
                      <div
                        className={`p-3 rounded-xl text-xs font-semibold ${
                          authSuccess
                            ? "bg-teal-soft text-teal"
                            : "bg-amber-soft text-amber"
                        }`}
                      >
                        {authNotice}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="submit"
                        disabled={authBusy}
                        className="btn-primary px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold"
                      >
                        {authBusy ? "Signing in..." : "Sign In"}
                      </button>
                      <Link
                        href="/signup"
                        className="px-4 py-2.5 rounded-xl bg-subtle border border-warm hover:border-strong text-xs font-bold text-primary transition"
                      >
                        Create Free Account
                      </Link>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {activeTab === "preferences" && (
            <div className="space-y-5">
              <div className="card-tactile rounded-3xl p-5 sm:p-6 space-y-4">
                <h2 className="font-serif-display font-bold text-xl m-0">
                  Studio Display Preferences
                </h2>

                <div className="tb-two-col">
                  <div className="p-4 rounded-2xl bg-subtle/60 border border-warm flex flex-col justify-between gap-3">
                    <div>
                      <span className="text-10 font-mono-num uppercase tracking-wider text-muted block">
                        Active Currency
                      </span>
                      <strong className="text-base text-primary block mt-1">
                        {currencyCfg.symbol} {currencyCfg.code} — {currencyCfg.name}
                      </strong>
                      <p className="text-xs text-secondary m-0 mt-1">
                        Used across trip budgets, itinerary stops, and expense splits.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenCurrencyModal}
                      className="px-3.5 py-2 rounded-xl bg-surface border border-warm hover:border-strong text-xs font-bold text-primary self-start transition"
                    >
                      Switch Currency (10)
                    </button>
                  </div>

                  <div className="p-4 rounded-2xl bg-subtle/60 border border-warm flex flex-col justify-between gap-3">
                    <div>
                      <span className="text-10 font-mono-num uppercase tracking-wider text-muted block">
                        Color Theme
                      </span>
                      <strong className="text-base text-primary block mt-1">
                        {theme === "dark" ? "Midnight Pine (Dark)" : "Warm Linen (Light)"}
                      </strong>
                      <p className="text-xs text-secondary m-0 mt-1">
                        Designed for bright daylight planning or low-glare evening reading.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleTheme}
                      className="px-3.5 py-2 rounded-xl bg-surface border border-warm hover:border-strong text-xs font-bold text-primary self-start inline-flex items-center gap-2 transition"
                    >
                      {theme === "dark" ? (
                        <>
                          <SunIcon className="w-4 h-4 text-accent" />
                          Switch to Warm Linen
                        </>
                      ) : (
                        <>
                          <MoonIcon className="w-4 h-4 text-accent" />
                          Switch to Midnight Pine
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="card-tactile rounded-3xl p-5 sm:p-6 space-y-4">
                <h3 className="font-serif-display font-bold text-lg m-0">
                  Help Us Improve TripBuddy
                </h3>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={onOpenFeedback}
                    className="px-4 py-2.5 rounded-xl bg-subtle border border-warm hover:border-strong text-xs font-bold text-primary inline-flex items-center gap-2 transition"
                  >
                    <FeedbackIcon className="w-4 h-4 text-accent" />
                    Share Flow Feedback
                  </button>
                  <button
                    type="button"
                    onClick={onOpenReportIssue}
                    className="px-4 py-2.5 rounded-xl bg-subtle border border-warm hover:border-strong text-xs font-bold text-primary inline-flex items-center gap-2 transition"
                  >
                    <IssueBugIcon className="w-4 h-4 text-accent" />
                    Report GitHub Issue
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "passport" && (
            <div className="space-y-5">
              <div className="card-tactile rounded-3xl p-5 sm:p-6 space-y-5">
                <div>
                  <h2 className="font-serif-display font-bold text-xl m-0">
                    Your Travel Passport
                  </h2>
                  <p className="text-xs text-secondary m-0 mt-1">
                    Live summary of trips stored in your active TripBuddy workspace.
                  </p>
                </div>

                <div className="tb-account-stats-grid">
                  <div className="p-4 rounded-2xl bg-subtle/60 border border-warm">
                    <span className="text-10 font-mono-num uppercase text-muted block">
                      Total Trips
                    </span>
                    <strong className="font-mono-num text-2xl font-bold text-primary block mt-1">
                      {trips.length}
                    </strong>
                  </div>
                  <div className="p-4 rounded-2xl bg-subtle/60 border border-warm">
                    <span className="text-10 font-mono-num uppercase text-muted block">
                      Upcoming / Completed
                    </span>
                    <strong className="font-mono-num text-2xl font-bold text-primary block mt-1">
                      {upcomingTrips.length} / {pastTrips.length}
                    </strong>
                  </div>
                  <div className="p-4 rounded-2xl bg-subtle/60 border border-warm">
                    <span className="text-10 font-mono-num uppercase text-muted block">
                      Combined Est. Budget
                    </span>
                    <strong className="font-mono-num text-2xl font-bold text-accent block mt-1">
                      {formatMoney(totalEstimatedInr, currency)}
                    </strong>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted m-0">
                    Saved Trips
                  </h3>
                  <div className="space-y-2">
                    {trips.slice(0, 5).map((t) => (
                      <div
                        key={t.id}
                        className="p-3.5 rounded-2xl bg-canvas border border-warm flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <strong className="text-sm text-primary block truncate">
                            {t.title}
                          </strong>
                          <span className="text-xs text-muted font-mono-num">
                            {t.destination} · {t.days.length} days · {t.dateRange}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenTrip(t.id)}
                          className="px-3 py-1.5 rounded-xl bg-subtle border border-warm hover:border-strong text-xs font-bold text-primary transition shrink-0"
                        >
                          Open Studio &rarr;
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
      </VerticalSectionTabs>
    </div>
  );
}
