"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type {
  AccountNotificationPrefs,
  CurrencyCode,
  ThemeMode,
} from "./types";
import { ACCOUNT_HOME_CITIES, CURRENCY_OPTIONS } from "./data";
import {
  AUTH_DEST_PREVIEWS,
  BUDGET_BY_STYLE,
  SIGNUP_BUDGET_STYLES,
  SIGNUP_INTEREST_OPTIONS,
  SIGNUP_PACE_OPTIONS,
  checkMobileOptional,
  checkUserIdOptional,
  deriveHandleFromEmailOrId,
  evaluatePasswordStrength,
  formatCompactBudget,
  isValidEmail,
  type AuthBudgetStyle,
  type AuthPace,
  type AuthPreviewDest,
} from "../../utils/authPreferences";
import { CheckIcon, CloseIcon, LogInIcon } from "./Artwork";

export type AuthModeTab = "signin" | "signup";

export interface CompletedSignupPayload {
  email: string;
  userId: string;
  handle: string;
  mobileNumber: string;
  interests: string[];
  pace: AuthPace;
  budgetStyle: AuthBudgetStyle;
  theme: ThemeMode;
  homeCity: string;
  currency: CurrencyCode;
  prefs: AccountNotificationPrefs;
  cloudVerified: boolean;
}

interface AuthSplitStudioProps {
  initialMode?: AuthModeTab;
  initialEmail?: string;
  initialHomeCity?: string;
  initialInterests?: string[];
  initialPace?: AuthPace;
  initialBudgetStyle?: AuthBudgetStyle;
  initialPrefs?: AccountNotificationPrefs;
  theme: ThemeMode;
  currency: CurrencyCode;
  guestName: string;
  onSelectTheme: (theme: ThemeMode) => void;
  onSelectCurrency: (currency: CurrencyCode) => void;
  onSignInSuccess: (email: string) => Promise<void>;
  onCompleteSignup: (payload: CompletedSignupPayload) => void;
  onContinueAsGuest: () => void;
  onToast: (msg: string) => void;
}

export function AuthSplitStudio({
  initialMode = "signin",
  initialEmail = "",
  initialHomeCity = "BOM",
  initialInterests = ["Local Food", "Sightseeing"],
  initialPace = "Balanced",
  initialBudgetStyle = "Balanced",
  initialPrefs = {
    emailNotifs: true,
    splitReminders: true,
    publicProfile: true,
  },
  theme,
  currency,
  guestName,
  onSelectTheme,
  onSelectCurrency,
  onSignInSuccess,
  onCompleteSignup,
  onContinueAsGuest,
  onToast,
}: AuthSplitStudioProps) {
  const [authMode, setAuthMode] = useState<AuthModeTab>(initialMode);
  const [dir, setDir] = useState<"next" | "prev">("next");
  const [signupStage, setSignupStage] = useState<1 | 2>(1);
  const [previewDest, setPreviewDest] = useState<AuthPreviewDest>("manali");
  const [shaking, setShaking] = useState(false);

  function switchAuthMode(next: AuthModeTab) {
    if (next === authMode) return;
    setDir(next === "signup" ? "next" : "prev");
    setAuthMode(next);
    setSignInNotice("");
    setSuNotice("");
  }

  // Sign In state
  const [signInEmail, setSignInEmail] = useState(initialEmail);
  const [signInPassword, setSignInPassword] = useState("");
  const [signInPwVisible, setSignInPwVisible] = useState(false);
  const [signInBusy, setSignInBusy] = useState(false);
  const [signInNotice, setSignInNotice] = useState("");

  // Create Account Stage 1 state
  const [suEmail, setSuEmail] = useState(initialEmail);
  const [suUserId, setSuUserId] = useState("");
  const [suMobile, setSuMobile] = useState("");
  const [suPassword, setSuPassword] = useState("");
  const [suPwVisible, setSuPwVisible] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [suNotice, setSuNotice] = useState("");

  // DOM refs so browser autofill values are read accurately even without onChange
  const suEmailRef = useRef<HTMLInputElement | null>(null);
  const suUserIdRef = useRef<HTMLInputElement | null>(null);
  const suMobileRef = useRef<HTMLInputElement | null>(null);
  const suPasswordRef = useRef<HTMLInputElement | null>(null);
  const siEmailRef = useRef<HTMLInputElement | null>(null);
  const siPasswordRef = useRef<HTMLInputElement | null>(null);

  // Create Account Stage 2 preferences
  const [interests, setInterests] = useState<string[]>(
    initialInterests.length > 0 ? initialInterests : ["Local Food", "Sightseeing"],
  );
  const [pace, setPace] = useState<AuthPace>(initialPace);
  const [budgetStyle, setBudgetStyle] = useState<AuthBudgetStyle>(initialBudgetStyle);
  const [homeCity, setHomeCity] = useState(initialHomeCity || "BOM");
  const [prefs, setPrefs] = useState<AccountNotificationPrefs>(initialPrefs);
  const [suSubmitting, setSuSubmitting] = useState(false);

  // OTP Modal state (when backend signup creates a user)
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [pendingUserId, setPendingUserId] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpNotice, setOtpNotice] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);

  // Legal terms modal
  const [legalTab, setLegalTab] = useState<"terms" | "privacy" | null>(null);

  useEffect(() => {
    function onEsc(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (legalTab) setLegalTab(null);
      else if (otpModalOpen) setOtpModalOpen(false);
    }
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [legalTab, otpModalOpen]);

  function triggerShake() {
    setShaking(false);
    requestAnimationFrame(() => setShaking(true));
    setTimeout(() => setShaking(false), 380);
  }

  const preview = AUTH_DEST_PREVIEWS[previewDest];
  const emailValid = isValidEmail(suEmail);
  const uidCheck = checkUserIdOptional(suUserId);
  const mobileCheck = checkMobileOptional(suMobile);
  const pwStrength = evaluatePasswordStrength(suPassword);

  const isDarkMiniMap = theme === "dark";
  const miniMapBg = isDarkMiniMap ? "#102820" : "#F6F2EB";
  const miniMapInk = isDarkMiniMap ? "#F3EEE6" : "#11382B";

  const visibleInterests = interests.slice(0, 3);
  const overflowCount = Math.max(0, interests.length - 3);
  const compactEstBudget = formatCompactBudget(
    BUDGET_BY_STYLE[budgetStyle],
    currency,
  );

  function toggleInterest(label: string) {
    setInterests((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label],
    );
  }

  async function handleSignInSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const rawEmail = (siEmailRef.current?.value ?? signInEmail).trim();
    const rawPass = siPasswordRef.current?.value ?? signInPassword;
    if (!rawEmail || !rawPass) {
      setSignInNotice("Enter both your email address and password.");
      triggerShake();
      return;
    }

    setSignInBusy(true);
    setSignInNotice("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: rawEmail, password: rawPass }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        message?: string;
      };
      if (!response.ok) {
        throw new Error(payload.message || "Unable to sign in right now.");
      }

      setSignInPassword("");
      await onSignInSuccess(rawEmail);
    } catch (err) {
      setSignInNotice(
        err instanceof Error ? err.message : "Unable to sign in right now.",
      );
      triggerShake();
    } finally {
      setSignInBusy(false);
    }
  }

  function handleContinueToStage2(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const domEmail = (suEmailRef.current?.value ?? suEmail).trim();
    const domUid = suUserIdRef.current?.value ?? suUserId;
    const domMobile = suMobileRef.current?.value ?? suMobile;
    const domPass = suPasswordRef.current?.value ?? suPassword;

    setSuEmail(domEmail);
    setSuUserId(domUid);
    setSuMobile(domMobile);
    setSuPassword(domPass);

    if (!isValidEmail(domEmail)) {
      setSuNotice("Please enter a valid email address.");
      triggerShake();
      return;
    }

    const uidRes = checkUserIdOptional(domUid);
    if (!uidRes.valid) {
      setSuNotice(uidRes.message || "Please check your User ID.");
      triggerShake();
      return;
    }

    const mobRes = checkMobileOptional(domMobile);
    if (!mobRes.valid) {
      setSuNotice(mobRes.message || "Please check your mobile number.");
      triggerShake();
      return;
    }

    const strength = evaluatePasswordStrength(domPass);
    if (!strength.rules.length8 || !strength.rules.upper || !strength.rules.number) {
      setSuNotice(
        "Password must be at least 8 characters with an uppercase letter and number.",
      );
      triggerShake();
      return;
    }

    if (!termsAccepted) {
      setSuNotice(
        "Please accept Vihaarii’s Terms & Conditions and Privacy Policy to continue.",
      );
      triggerShake();
      return;
    }

    setSuNotice("");
    setDir("next");
    setSignupStage(2);
  }

  function finalizeLocalSignup(cloudVerified: boolean) {
    const cleanUid = checkUserIdOptional(suUserId).normalized;
    const cleanMobile = checkMobileOptional(suMobile).normalized;
    const handle = deriveHandleFromEmailOrId(suEmail, cleanUid);

    const payload: CompletedSignupPayload = {
      email: suEmail.trim(),
      userId: cleanUid,
      handle,
      mobileNumber: cleanMobile,
      interests: [...interests],
      pace,
      budgetStyle,
      theme,
      homeCity,
      currency,
      prefs: { ...prefs },
      cloudVerified,
    };

    // Never keep password in React state or persist it
    setSuPassword("");
    if (suPasswordRef.current) suPasswordRef.current.value = "";
    onCompleteSignup(payload);
  }

  async function handleSubmitStage2(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSuSubmitting(true);
    setSuNotice("");

    const cleanUid = checkUserIdOptional(suUserId).normalized;
    const cleanMobile = checkMobileOptional(suMobile).normalized;
    const displayName =
      cleanUid || suEmail.trim().split("@")[0] || "Explorer";

    try {
      const signupRes = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: displayName,
          email: suEmail.trim(),
          password: suPassword,
          isTermsAccepted: termsAccepted,
          mobileNum: cleanMobile,
          notificationsOptIn: prefs.emailNotifs ? ["email"] : [],
        }),
      });
      const body = (await signupRes.json().catch(() => ({}))) as {
        message?: string;
      };

      if (signupRes.ok) {
        const createdId = signupRes.headers.get("X-User-ID");
        if (createdId) {
          setPendingUserId(createdId);
          setOtpCode("");
          setOtpNotice(`Enter the 6-digit code sent to ${suEmail.trim()}.`);
          setOtpModalOpen(true);
          return;
        }
        finalizeLocalSignup(true);
        return;
      }

      // If client-side conflict or bad input (4xx), surface backend message directly
      if (signupRes.status >= 400 && signupRes.status < 500) {
        setSuNotice(body.message || "Could not create account with those details.");
        triggerShake();
        return;
      }

      // If Accounts microservice is offline (5xx), complete local workspace setup cleanly
      onToast("Accounts service offline — saved preferences locally.");
      finalizeLocalSignup(false);
    } catch {
      onToast("Accounts service unreachable — saved preferences locally.");
      finalizeLocalSignup(false);
    } finally {
      setSuSubmitting(false);
    }
  }

  async function handleVerifyOtpSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const digits = otpCode.replace(/\D/g, "");
    if (digits.length !== 6) {
      setOtpNotice("Enter all 6 verification digits.");
      return;
    }

    setOtpBusy(true);
    setOtpNotice("");

    try {
      const verifyRes = await fetch("/api/auth/verify-email", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: suEmail.trim(),
          otp: digits,
        }),
      });
      const verifyBody = (await verifyRes.json().catch(() => ({}))) as {
        message?: string;
      };
      if (!verifyRes.ok) {
        throw new Error(verifyBody.message || "Invalid verification code.");
      }

      const cleanUid = checkUserIdOptional(suUserId).normalized;
      const cleanMobile = checkMobileOptional(suMobile).normalized;

      await fetch("/api/account/user/details", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: pendingUserId,
          name: cleanUid || suEmail.trim().split("@")[0] || "Explorer",
          email: suEmail.trim(),
          mobile_number: cleanMobile,
          travel_preferences: {
            interests,
            sightseeing_pace: pace,
            stay_type: budgetStyle,
            notification_preferences: {
              email_updates: prefs.emailNotifs,
              whatsapp_updates: prefs.splitReminders,
            },
          },
        }),
      }).catch(() => {});

      setOtpModalOpen(false);
      finalizeLocalSignup(true);
    } catch (err) {
      setOtpNotice(
        err instanceof Error ? err.message : "Could not verify your email.",
      );
    } finally {
      setOtpBusy(false);
    }
  }

  const miniPath = (() => {
    const [p0, p1, p2] = preview.stops;
    if (!p0 || !p1 || !p2) return "";
    const cx = Math.round(2 * p1.x - 0.5 * (p0.x + p2.x));
    const cy = Math.round(2 * p1.y - 0.5 * (p0.y + p2.y));
    return `M ${p0.x} ${p0.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`;
  })();

  return (
    <div className="auth-scene">
      {/* Background SVG contours, dashed arc & layered mountain ridges */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        className="auth-topo-bg"
        aria-hidden="true"
      >
        <path
          d="M-60 220 Q 320 90 740 210 T 1500 130"
          className="auth-topo-line"
        />
        <path
          d="M-60 440 Q 420 330 820 430 T 1500 360"
          className="auth-topo-line"
        />
        <path
          d="M120 620 Q 560 180 1240 280"
          className="auth-arc-line hero-arc-flow"
        />
        <path
          d="M0 720 Q 260 610 540 680 T 1100 630 T 1440 690 L 1440 900 L 0 900 Z"
          className="auth-ridge-far"
        />
        <path
          d="M0 780 Q 340 690 720 755 T 1440 735 L 1440 900 L 0 900 Z"
          className="auth-ridge-mid"
        />
        <path
          d="M0 835 Q 420 770 860 830 T 1440 805 L 1440 900 L 0 900 Z"
          className="auth-ridge-near"
        />
      </svg>

      <div className="auth-split card-tactile view-enter">
        {/* Left Deep Forest Pine Showcase */}
        <aside className="auth-showcase" aria-label="Vihaarii preview showcase">
          <div className="auth-showcase-glow" aria-hidden="true" />

          <div className="relative space-y-3.5">
            <span className="auth-showcase-eyebrow">
              <span className="auth-showcase-dot" aria-hidden="true" />
              <span>AI Travel Studio</span>
            </span>

            <h1
              id="auth-showcase-heading"
              className="font-serif-display text-2xl sm:text-3xl font-bold text-[#F6F2EB] m-0 leading-tight"
            >
              {authMode === "signup" && signupStage === 2
                ? "Tailoring your first journey to your pace."
                : "Every road, stay, and split — mapped in one place."}
            </h1>

            {/* Live Route Preview Postcard */}
            <div id="auth-preview-card" className="auth-preview-card">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="auth-dest-tabs" role="tablist" aria-label="Preview destination">
                  {(["manali", "goa", "kyoto"] as const).map((id) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={previewDest === id}
                      onClick={() => setPreviewDest(id)}
                      className={`auth-dest-tab ${previewDest === id ? "is-active" : ""}`}
                    >
                      {AUTH_DEST_PREVIEWS[id].label}
                    </button>
                  ))}
                </div>
                <span className="font-mono-num text-10 text-white/75">
                  {preview.airportCode}
                </span>
              </div>

              <div className="auth-mini-map" style={{ backgroundColor: miniMapBg }}>
                <svg
                  viewBox="0 0 320 110"
                  preserveAspectRatio="xMidYMid slice"
                  className="w-full h-full block"
                  aria-hidden="true"
                >
                  <rect width="320" height="110" fill={miniMapBg} />
                  <path
                    d="M-10 32 Q 80 14 160 36 T 330 22"
                    fill="none"
                    stroke={miniMapInk}
                    strokeOpacity="0.1"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M-10 78 Q 105 58 205 84 T 330 68"
                    fill="none"
                    stroke={miniMapInk}
                    strokeOpacity="0.08"
                    strokeWidth="1.2"
                  />
                  <path
                    d={miniPath}
                    fill="none"
                    stroke="#FFFDF9"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeOpacity="0.85"
                  />
                  <path
                    d={miniPath}
                    fill="none"
                    stroke="#EA6542"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="hero-arc-flow"
                  />
                  {preview.stops.map((st, idx) => (
                    <g key={idx} transform={`translate(${st.x}, ${st.y})`}>
                      <circle
                        r="11"
                        fill={st.isHotel ? "#0F766E" : idx === preview.stops.length - 1 ? "#EA6542" : "#11382B"}
                        stroke="#FFFDF9"
                        strokeWidth="2"
                      />
                      <text
                        textAnchor="middle"
                        dy="3.5"
                        fill="#FFFDF9"
                        fontSize="9"
                        fontFamily="var(--font-mono)"
                        fontWeight="600"
                      >
                        {st.badge}
                      </text>
                    </g>
                  ))}
                </svg>

                <span className="auth-mini-map-day font-mono-num">
                  {preview.dayMeta}
                </span>
                <span className="auth-mini-map-badge font-mono-num">
                  <span className="tb-emerald-dot" aria-hidden="true" />
                  <span>{preview.routeMeta}</span>
                </span>
              </div>

              <div className="text-11 text-white/85 mt-2 truncate">
                {preview.routePathLabel}
              </div>
            </div>

            {/* Live Boarding Pass Strip */}
            <div className="auth-ticket">
              <div className="flex items-center justify-between gap-2">
                <div className="font-mono-num font-bold text-sm text-[#F6F2EB] flex items-center gap-2">
                  <span>{homeCity}</span>
                  <span className="text-white/45">—</span>
                  <span className="text-accent">✈</span>
                  <span className="text-white/45">—</span>
                  <span>{preview.airportCode}</span>
                </div>
                <div className="text-right font-mono-num">
                  <span className="text-xs font-bold text-[#F9D9C8]">
                    {compactEstBudget}
                  </span>
                  <span className="block text-10 text-white/70">
                    {pace} · {currency}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                {visibleInterests.map((tag) => (
                  <span key={tag} className="auth-ticket-pill">
                    {tag}
                  </span>
                ))}
                {overflowCount > 0 && (
                  <span className="auth-ticket-pill">+{overflowCount}</span>
                )}
              </div>
            </div>
          </div>

          <div className="relative space-y-2.5 pt-2">
            <div className="auth-pillars">
              <div className="auth-pillar">
                <div className="font-bold text-xs text-[#F6F2EB]">Real Maps</div>
                <div className="text-10 text-white/70">OSRM &amp; GPS pins</div>
              </div>
              <div className="auth-pillar">
                <div className="font-bold text-xs text-[#F6F2EB]">Group Polls</div>
                <div className="text-10 text-white/70">Votes &amp; splits</div>
              </div>
              <div className="auth-pillar">
                <div className="font-bold text-xs text-[#F6F2EB]">10 FX</div>
                <div className="text-10 text-white/70">Auto currency</div>
              </div>
            </div>

            <div className="auth-social-bar">
              <div className="auth-av-stack" aria-hidden="true">
                <span>AD</span>
                <span>VR</span>
                <span>MK</span>
                <span>AS</span>
              </div>
              <div className="text-11 text-white/85 min-w-0">
                <strong className="text-[#F9D9C8]">4.9 ★ · 14k+ travelers</strong>{" "}
                <span className="text-white/70">“Replaced 6 tabs instantly.”</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Form Pane (updates in place without remounting Showcase) */}
        <section
          id="auth-form-pane"
          className={`auth-form-pane${shaking ? " auth-shake" : ""}`}
          aria-label="Authentication and preferences form"
        >
          <div className="auth-form-head">
            <div
              className="auth-switch"
              data-active={authMode}
              role="tablist"
              aria-label="Account access"
            >
              <div className="auth-switch-pill" aria-hidden="true" />
              <button
                type="button"
                role="tab"
                aria-selected={authMode === "signin"}
                onClick={() => switchAuthMode("signin")}
                className={`auth-switch-btn ${authMode === "signin" ? "is-active" : ""}`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === "signup"}
                onClick={() => switchAuthMode("signup")}
                className={`auth-switch-btn ${authMode === "signup" ? "is-active" : ""}`}
              >
                Create Account
              </button>
            </div>

            {authMode === "signup" && (
              <div className="auth-stepper font-mono-num" aria-label="Signup progress">
                <span className={`auth-step-pill ${signupStage === 1 ? "is-active" : "is-done"}`}>
                  1 Details
                </span>
                <span className="text-muted">—</span>
                <span className={`auth-step-pill ${signupStage === 2 ? "is-active" : ""}`}>
                  2 Prefs
                </span>
              </div>
            )}
          </div>

          <div
            key={`${authMode}-${authMode === "signup" ? signupStage : "0"}`}
            className={`auth-panel-slot ${dir === "next" ? "auth-panel-next" : "auth-panel-prev"}`}
          >
          {authMode === "signin" ? (
            <div className="auth-pane-scroll space-y-4">
              <div>
                <h2 className="font-serif-display text-2xl font-bold text-primary m-0">
                  Welcome back
                </h2>
                <p className="text-xs sm:text-sm text-secondary mt-1 mb-0">
                  Sign in to access saved itineraries, squad splits, and preferences.
                </p>
              </div>

              <form onSubmit={handleSignInSubmit} className="space-y-3.5">
                <div>
                  <label htmlFor="si-email" className="block text-11 font-semibold text-secondary mb-1">
                    Email
                  </label>
                  <input
                    id="si-email"
                    ref={siEmailRef}
                    type="email"
                    required
                    value={signInEmail}
                    onChange={(e) => setSignInEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="input-tactile w-full tb-acc-input rounded-xl px-3.5 text-sm"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="si-password" className="block text-11 font-semibold text-secondary">
                      Password
                    </label>
                    <Link href="/password-reset" className="text-11 font-bold text-accent hover:underline">
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <input
                      id="si-password"
                      ref={siPasswordRef}
                      type={signInPwVisible ? "text" : "password"}
                      required
                      value={signInPassword}
                      onChange={(e) => setSignInPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="input-tactile w-full tb-acc-input rounded-xl px-3.5 pr-12 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setSignInPwVisible((v) => !v)}
                      className="auth-pw-eye"
                      aria-label={signInPwVisible ? "Hide password" : "Show password"}
                    >
                      {signInPwVisible ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                {signInNotice && (
                  <div className="p-3 rounded-xl bg-amber-soft text-amber text-xs font-semibold" role="alert">
                    {signInNotice}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={signInBusy}
                  className="btn-primary btn-sheen w-full tb-acc-pill-cta rounded-full text-sm font-bold flex items-center justify-center gap-2"
                >
                  <LogInIcon className="w-4 h-4" />
                  <span>{signInBusy ? "Signing In..." : "Sign In"}</span>
                </button>
              </form>

              <div className="tb-acc-or-divider">
                <span className="tb-acc-or-line" />
                <span className="text-10 font-semibold uppercase text-muted">or</span>
                <span className="tb-acc-or-line" />
              </div>

              <button
                type="button"
                onClick={onContinueAsGuest}
                className="chip-press w-full tb-acc-secondary-btn rounded-full bg-subtle border border-warm hover:border-strong text-xs font-bold text-primary"
              >
                Continue as Guest
              </button>
              <p className="auth-guest-note">
                Explore &amp; plan immediately · {guestName ? `${guestName} mode` : "Guest mode"}
              </p>
            </div>
          ) : signupStage === 1 ? (
            <form onSubmit={handleContinueToStage2} className="auth-pane-scroll space-y-3">
              <div>
                <h2 className="font-serif-display text-2xl font-bold text-primary m-0">
                  Create your Vihaarii pass
                </h2>
                <p className="text-xs sm:text-sm text-secondary mt-1 mb-0">
                  Step 1 of 2 — Account details, then tailor your travel DNA.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="su-email" className="block text-11 font-semibold text-secondary">
                    Email *
                  </label>
                  {suEmail.trim().length > 0 && (
                    <span className={`text-10 font-mono-num font-bold ${emailValid ? "text-teal" : "text-accent"}`}>
                      {emailValid ? "✓ Valid" : "Enter valid email"}
                    </span>
                  )}
                </div>
                <input
                  id="su-email"
                  ref={suEmailRef}
                  type="email"
                  required
                  value={suEmail}
                  onChange={(e) => setSuEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="input-tactile w-full tb-acc-input rounded-xl px-3.5 text-sm"
                />
              </div>

              <div className="auth-row-2">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="su-uid" className="block text-11 font-semibold text-secondary">
                      User ID <span className="text-muted">(optional)</span>
                    </label>
                    {suUserId.trim().length > 0 && (
                      <span className={`text-10 font-mono-num font-bold ${uidCheck.valid ? "text-teal" : "text-accent"}`}>
                        {uidCheck.valid ? `@${uidCheck.normalized}` : "Invalid"}
                      </span>
                    )}
                  </div>
                  <input
                    id="su-uid"
                    ref={suUserIdRef}
                    type="text"
                    value={suUserId}
                    onChange={(e) => setSuUserId(e.target.value)}
                    placeholder="@explorer"
                    className="input-tactile w-full tb-acc-input rounded-xl px-3.5 text-sm font-mono-num"
                  />
                  {!uidCheck.valid && uidCheck.message && (
                    <div className="text-10 text-accent mt-0.5">{uidCheck.message}</div>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="su-mobile" className="block text-11 font-semibold text-secondary">
                      Mobile <span className="text-muted">(optional)</span>
                    </label>
                    {suMobile.trim().length > 0 && (
                      <span className={`text-10 font-mono-num font-bold ${mobileCheck.valid ? "text-teal" : "text-accent"}`}>
                        {mobileCheck.valid ? "✓ Ready" : "7–15 digits"}
                      </span>
                    )}
                  </div>
                  <input
                    id="su-mobile"
                    ref={suMobileRef}
                    type="tel"
                    value={suMobile}
                    onChange={(e) => setSuMobile(e.target.value)}
                    placeholder="+91 98201 44510"
                    className="input-tactile w-full tb-acc-input rounded-xl px-3.5 text-sm font-mono-num"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="su-password" className="block text-11 font-semibold text-secondary">
                    Password *
                  </label>
                  <span className="text-10 font-mono-num font-bold text-secondary">
                    {pwStrength.label}
                  </span>
                </div>
                <div className="relative">
                  <input
                    id="su-password"
                    ref={suPasswordRef}
                    type={suPwVisible ? "text" : "password"}
                    required
                    value={suPassword}
                    onChange={(e) => setSuPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="input-tactile w-full tb-acc-input rounded-xl px-3.5 pr-12 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setSuPwVisible((v) => !v)}
                    className="auth-pw-eye"
                    aria-label={suPwVisible ? "Hide password" : "Show password"}
                  >
                    {suPwVisible ? "Hide" : "Show"}
                  </button>
                </div>

                {/* 4-bar strength meter + 4 rule pills */}
                <div id="su-pw-meter" className="auth-pw-meter mt-2">
                  {[1, 2, 3, 4].map((bar) => (
                    <span
                      key={bar}
                      className={`auth-pw-bar ${
                        pwStrength.score >= bar ? `is-level-${pwStrength.score}` : ""
                      }`}
                    />
                  ))}
                </div>
                <div className="auth-pw-rules flex flex-wrap gap-1.5 mt-2">
                  {[
                    { key: "length8", label: "8+ chars", met: pwStrength.rules.length8 },
                    { key: "upper", label: "Uppercase", met: pwStrength.rules.upper },
                    { key: "number", label: "Number", met: pwStrength.rules.number },
                    { key: "symbol", label: "Symbol", met: pwStrength.rules.symbol },
                  ].map((rule) => (
                    <span
                      key={rule.key}
                      className={`auth-rule-pill font-mono-num ${rule.met ? "is-met" : ""}`}
                    >
                      {rule.met ? "✓ " : ""}{rule.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Terms & Conditions Consent Row */}
              <div className="auth-terms-row">
                <label className="auth-terms-check-label">
                  <input
                    id="su-terms"
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => {
                      setTermsAccepted(e.target.checked);
                      if (e.target.checked && suNotice.includes("Terms")) {
                        setSuNotice("");
                      }
                    }}
                    className="auth-terms-checkbox"
                  />
                  <span className="text-11 text-secondary leading-snug">
                    I agree to the{" "}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setLegalTab("terms");
                      }}
                      className="auth-terms-link"
                    >
                      Terms &amp; Conditions
                    </button>{" "}
                    and{" "}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setLegalTab("privacy");
                      }}
                      className="auth-terms-link"
                    >
                      Privacy Policy
                    </button>
                  </span>
                </label>
              </div>

              {suNotice && (
                <div className="p-3 rounded-xl bg-amber-soft text-amber text-xs font-semibold" role="alert">
                  {suNotice}
                </div>
              )}

              <button
                type="submit"
                className="btn-primary btn-sheen btn-arrow-nudge w-full tb-acc-pill-cta rounded-full text-sm font-bold"
              >
                Continue to Preferences <span className="arrow-glyph">→</span>
              </button>

              <div className="tb-acc-or-divider">
                <span className="tb-acc-or-line" />
                <span className="text-10 font-semibold uppercase text-muted">or</span>
                <span className="tb-acc-or-line" />
              </div>

              <button
                type="button"
                onClick={onContinueAsGuest}
                className="chip-press w-full tb-acc-secondary-btn rounded-full bg-subtle border border-warm hover:border-strong text-xs font-bold text-primary"
              >
                Continue as Guest
              </button>
              <p className="auth-guest-note">
                Explore &amp; plan immediately without signing up right now.
              </p>
            </form>
          ) : (
            <form onSubmit={handleSubmitStage2} className="auth-stage2-form">
              {/* Internally scrollable preferences body */}
              <div className="auth-prefs-scroll space-y-3.5">
                {/* Stage 1 Summary Bar */}
                <div className="auth-stage-summary">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-primary truncate">{suEmail}</div>
                    <div className="text-11 font-mono-num text-muted">
                      {uidCheck.normalized ? `@${uidCheck.normalized}` : "ID skipped"}
                      {mobileCheck.normalized ? ` · ${mobileCheck.normalized}` : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDir("prev");
                      setSignupStage(1);
                      setSuNotice("");
                    }}
                    className="text-xs font-bold text-accent bg-transparent border-0 p-0 hover:underline shrink-0"
                  >
                    Edit
                  </button>
                </div>

                {/* Travel Interests (9 multi-select chips) */}
                <div>
                  <div className="text-11 font-bold uppercase tracking-wider text-muted mb-2">
                    Travel Interests
                  </div>
                  <div className="auth-vibe-grid">
                    {SIGNUP_INTEREST_OPTIONS.map((tag) => {
                      const active = interests.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleInterest(tag)}
                          className={`auth-vibe-chip chip-press ${active ? "is-active" : ""}`}
                          aria-pressed={active}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Pace & Budget Style */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-11 font-bold uppercase tracking-wider text-muted mb-1.5">
                      Pace
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {SIGNUP_PACE_OPTIONS.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPace(p)}
                          className={`auth-choice-card ${pace === p ? "is-active" : ""}`}
                        >
                          <span className="text-11 font-bold text-primary">{p}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-11 font-bold uppercase tracking-wider text-muted mb-1.5">
                      Budget Style
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {SIGNUP_BUDGET_STYLES.map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setBudgetStyle(b)}
                          className={`auth-choice-card ${budgetStyle === b ? "is-active" : ""}`}
                        >
                          <span className="text-11 font-bold text-primary">{b}</span>
                          <span className="text-10 font-mono-num text-muted">
                            {formatCompactBudget(BUDGET_BY_STYLE[b], currency)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Theme Selector */}
                <div>
                  <div className="text-11 font-bold uppercase tracking-wider text-muted mb-1.5">
                    Reading Theme
                  </div>
                  <div className="auth-theme-grid">
                    <button
                      type="button"
                      onClick={() => onSelectTheme("light")}
                      className={`auth-theme-card chip-press ${theme === "light" ? "is-active" : ""}`}
                    >
                      <span
                        className="auth-theme-swatch"
                        style={{ background: "linear-gradient(135deg,#F6F2EB 50%,#11382B 50%)" }}
                      />
                      <span className="text-xs font-bold text-primary">Warm Linen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectTheme("dark")}
                      className={`auth-theme-card chip-press ${theme === "dark" ? "is-active" : ""}`}
                    >
                      <span
                        className="auth-theme-swatch"
                        style={{ background: "linear-gradient(135deg,#0B1612 50%,#EA6542 50%)" }}
                      />
                      <span className="text-xs font-bold text-primary">Midnight Pine</span>
                    </button>
                  </div>
                </div>

                {/* Home City & Currency */}
                <div className="auth-row-2">
                  <div>
                    <label htmlFor="su-city" className="block text-11 font-semibold text-secondary mb-1">
                      Home City
                    </label>
                    <select
                      id="su-city"
                      value={homeCity}
                      onChange={(e) => setHomeCity(e.target.value)}
                      className="input-tactile w-full tb-acc-input rounded-xl px-3 text-xs font-semibold"
                    >
                      {ACCOUNT_HOME_CITIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="su-curr" className="block text-11 font-semibold text-secondary mb-1">
                      Currency
                    </label>
                    <select
                      id="su-curr"
                      value={currency}
                      onChange={(e) => onSelectCurrency(e.target.value as CurrencyCode)}
                      className="input-tactile w-full tb-acc-input rounded-xl px-3 text-xs font-mono-num font-semibold"
                    >
                      {CURRENCY_OPTIONS.map((opt) => (
                        <option key={opt.code} value={opt.code}>
                          {opt.flag} {opt.code} ({opt.symbol})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 3 Notification Switches */}
                <div className="space-y-2 pt-1">
                  {(
                    [
                      { key: "emailNotifs", label: "Itinerary & flight alerts" },
                      { key: "splitReminders", label: "Expense settlement nudges" },
                      { key: "publicProfile", label: "Public traveler profile" },
                    ] as const
                  ).map((item) => {
                    const isOn = prefs[item.key];
                    return (
                      <div key={item.key} className="auth-pref-row">
                        <span className="text-xs font-semibold text-primary">
                          {item.label}
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isOn}
                          aria-label={item.label}
                          onClick={() =>
                            setPrefs((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                          }
                          className="switch-track tb-switch-track shrink-0"
                          style={{
                            backgroundColor: isOn ? "var(--accent-primary)" : "var(--border-warm)",
                          }}
                        >
                          <span
                            className="switch-thumb tb-switch-thumb"
                            style={{
                              transform: `translate3d(${isOn ? "20px" : "0px"}, 0, 0)`,
                            }}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sticky Stage 2 Action Footer */}
              <div className="auth-form-footer space-y-2">
                {suNotice && (
                  <div className="p-3 rounded-xl bg-amber-soft text-amber text-xs font-semibold" role="alert">
                    {suNotice}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={suSubmitting}
                  className="btn-primary btn-sheen btn-arrow-nudge w-full tb-acc-pill-cta rounded-full text-sm font-bold"
                >
                  {suSubmitting ? "Setting up your pass..." : "Complete Setup & Explore"}{" "}
                  <span className="arrow-glyph">→</span>
                </button>

                <button
                  type="button"
                  onClick={onContinueAsGuest}
                  className="auth-guest-inline-btn"
                >
                  Skip signup for now — Continue as Guest
                </button>
              </div>
            </form>
          )}
          </div>
        </section>
      </div>

      {/* Email OTP Verification Modal (when backend issues X-User-ID) */}
      {otpModalOpen && (
        <div
          className="tb-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Verify your email"
          onClick={() => setOtpModalOpen(false)}
        >
          <div
            className="card-tactile tb-modal-card p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-warm">
              <h3 className="font-serif-display font-bold text-xl m-0">
                Verify your email
              </h3>
              <button
                type="button"
                onClick={() => setOtpModalOpen(false)}
                className="p-1.5 rounded-lg bg-transparent border-0 text-muted hover:text-primary"
                aria-label="Close"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
              <div>
                <label htmlFor="su-otp" className="block text-xs font-bold mb-1">
                  6-Digit Verification Code
                </label>
                <input
                  id="su-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-base font-mono-num text-center"
                />
              </div>
              {otpNotice && (
                <div className="text-xs font-semibold text-secondary">{otpNotice}</div>
              )}
              <button
                type="submit"
                disabled={otpBusy}
                className="btn-primary w-full py-2.5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-1.5"
              >
                <CheckIcon className="w-4 h-4" />
                <span>{otpBusy ? "Verifying..." : "Verify & Continue"}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Terms & Privacy Modal */}
      {legalTab && (
        <div
          className="tb-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={legalTab === "terms" ? "Terms & Conditions" : "Privacy Policy"}
          onClick={() => setLegalTab(null)}
        >
          <div
            className="card-tactile tb-modal-card p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-warm">
              <div>
                <span className="text-10 font-mono-num font-bold uppercase tracking-wider text-accent">
                  Vihaarii Legal · Updated Dec 2026
                </span>
                <h3 className="font-serif-display font-bold text-xl m-0 mt-0.5">
                  {legalTab === "terms" ? "Terms & Conditions" : "Privacy Policy"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLegalTab(null)}
                className="p-1.5 rounded-lg bg-transparent border-0 text-muted hover:text-primary"
                aria-label="Close"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            {/* Segmented Tab Switcher */}
            <div className="auth-legal-tabs" role="tablist" aria-label="Legal document selector">
              <button
                type="button"
                role="tab"
                aria-selected={legalTab === "terms"}
                onClick={() => setLegalTab("terms")}
                className={`auth-legal-tab ${legalTab === "terms" ? "is-active" : ""}`}
              >
                Terms &amp; Conditions
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={legalTab === "privacy"}
                onClick={() => setLegalTab("privacy")}
                className={`auth-legal-tab ${legalTab === "privacy" ? "is-active" : ""}`}
              >
                Privacy Policy
              </button>
            </div>

            <div className="auth-legal-body space-y-2.5">
              {legalTab === "terms" ? (
                <>
                  <div className="auth-legal-card">
                    <div className="text-xs font-bold text-primary mb-1">
                      1. AI Itineraries &amp; Travel Briefs
                    </div>
                    <p className="text-xs text-secondary m-0 leading-relaxed">
                      Vihaarii generates AI-assisted day plans, route estimates, and
                      research briefs. Timings, venue hours, and distances are planning
                      guides and should be confirmed locally before departure.
                    </p>
                  </div>
                  <div className="auth-legal-card">
                    <div className="text-xs font-bold text-primary mb-1">
                      2. Flight Status &amp; Stay Research
                    </div>
                    <p className="text-xs text-secondary m-0 leading-relaxed">
                      Flight status entries and hotel research links do not represent live
                      fares, seat availability, or confirmed bookings. Verify ticket
                      pricing, visas, and cancellation policies directly with providers.
                    </p>
                  </div>
                  <div className="auth-legal-card">
                    <div className="text-xs font-bold text-primary mb-1">
                      3. Guest Access &amp; Account Upgrades
                    </div>
                    <p className="text-xs text-secondary m-0 leading-relaxed">
                      You may browse and plan as a Guest without an account. Future updates
                      may introduce guest session limits; signed-in accounts keep
                      cross-device sync and collaborative trips unlocked.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="auth-legal-card">
                    <div className="text-xs font-bold text-primary mb-1">
                      1. Saved Travel DNA &amp; Preferences
                    </div>
                    <p className="text-xs text-secondary m-0 leading-relaxed">
                      Your home city, currency, reading theme, travel pace, and
                      interests are saved locally in your browser workspace and synced
                      to your Vihaarii profile when signed in.
                    </p>
                  </div>
                  <div className="auth-legal-card">
                    <div className="text-xs font-bold text-primary mb-1">
                      2. Credential &amp; Storage Hygiene
                    </div>
                    <p className="text-xs text-secondary m-0 leading-relaxed">
                      Passwords are never written to browser local storage and are sent
                      strictly over authenticated signup or login endpoints.
                    </p>
                  </div>
                  <div className="auth-legal-card">
                    <div className="text-xs font-bold text-primary mb-1">
                      3. Optional Location &amp; Controls
                    </div>
                    <p className="text-xs text-secondary m-0 leading-relaxed">
                      Location sharing is strictly opt-in for automatic origin detection.
                      You can clear your local workspace or switch accounts anytime from
                      Account Settings.
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-warm">
              <button
                type="button"
                onClick={() => setLegalTab(null)}
                className="chip-press px-4 py-2 rounded-xl bg-subtle border border-warm text-xs font-bold text-primary"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setTermsAccepted(true);
                  if (suNotice.includes("Terms")) setSuNotice("");
                  setLegalTab(null);
                }}
                className="btn-primary px-5 py-2 rounded-xl text-xs font-bold"
              >
                Accept &amp; Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
