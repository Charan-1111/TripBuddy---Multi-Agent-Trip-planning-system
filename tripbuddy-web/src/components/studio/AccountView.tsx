"use client";

import Link from "next/link";
import {
  FormEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type {
  AccountFriend,
  AccountNotificationPrefs,
  AccountUserProfile,
  AccountWorkspaceState,
  CommunityReview,
  CurrencyCode,
  ThemeMode,
  Trip,
} from "./types";
import {
  ACCOUNT_AVATAR_SWATCHES,
  ACCOUNT_HOME_CITIES,
  getCurrencyConfig,
} from "./data";
import {
  CheckIcon,
  ChevronRightIcon,
  CloseIcon,
  CopyIcon,
  EditIcon,
  GlobeIcon,
  LogInIcon,
  LogOutIcon,
  MailIcon,
  PhoneIcon,
  PinIcon,
  SearchIcon,
  ShieldIcon,
  TrashIcon,
  TripBuddyLogoSvg,
  UserIcon,
  UserPlusIcon,
  UsersIcon,
} from "./Artwork";

export type AccountTab = "profile" | "friends" | "preferences";
const ACCOUNT_TAB_ORDER: AccountTab[] = ["profile", "friends", "preferences"];

interface AccountViewProps {
  profile: AccountUserProfile;
  workspace: AccountWorkspaceState;
  trips: Trip[];
  activeTrip: Trip;
  reviews: CommunityReview[];
  currency: CurrencyCode;
  currencyLocationLabel: string;
  theme: ThemeMode;
  threadId: string | null;
  onUpdateWorkspace: (
    updater: (prev: AccountWorkspaceState) => AccountWorkspaceState,
  ) => void;
  onOpenCurrencyModal: () => void;
  onOpenAddFriendModal: () => void;
  onOpenLogoutModal: () => void;
  onSelectTheme: (target: ThemeMode) => void;
  onSwitchToTrips: () => void;
  onSwitchToCommunity: () => void;
  onAddFriendToActiveTrip: (friend: AccountFriend) => void;
  onResetThread: () => void;
  onCopyThreadId: (text: string) => void;
  onProfileRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
  onOpenFeedback: () => void;
  onOpenReportIssue: () => void;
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

function parseStyleTags(str = ""): string[] {
  return str
    .split(/[·,|]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);
}

export function AccountView({
  profile,
  workspace,
  trips,
  activeTrip,
  reviews,
  currency,
  currencyLocationLabel,
  theme,
  threadId,
  onUpdateWorkspace,
  onOpenCurrencyModal,
  onOpenAddFriendModal,
  onOpenLogoutModal,
  onSelectTheme,
  onSwitchToTrips,
  onSwitchToCommunity,
  onAddFriendToActiveTrip,
  onResetThread,
  onCopyThreadId,
  onProfileRefresh,
  onToast,
  onOpenFeedback,
  onOpenReportIssue,
}: AccountViewProps) {
  const [activeTab, setActiveTab] = useState<AccountTab>("profile");
  const [editingProfile, setEditingProfile] = useState(false);
  const [friendSearch, setFriendSearch] = useState("");
  const [collapsingIds, setCollapsingIds] = useState<Record<string, boolean>>({});
  const [tabTransitionClass, setTabTransitionClass] = useState("");
  const tabExitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabEnterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Segmented pill indicator
  const tabBarRef = useRef<HTMLDivElement | null>(null);
  const tabBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const pillInitRef = useRef(false);
  const [pillStyle, setPillStyle] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({ left: 0, width: 0, ready: false });

  // Draft Edit Profile state
  const extras = workspace.profile;
  const resolvedName = extras.name || profile.name || "Kabir Mehta";
  const resolvedEmail =
    extras.email || profile.email || "explorer@tripbuddy.app";
  const resolvedInitials = getInitials(resolvedName);
  const resolvedHomeCity =
    ACCOUNT_HOME_CITIES.find((c) => c.code === extras.homeCity) ??
    ACCOUNT_HOME_CITIES[0];

  const [draftName, setDraftName] = useState(resolvedName);
  const [draftHandle, setDraftHandle] = useState(extras.handle);
  const [draftEmail, setDraftEmail] = useState(resolvedEmail);
  const [draftPhone, setDraftPhone] = useState(extras.phone);
  const [draftCity, setDraftCity] = useState(extras.homeCity);
  const [draftStyle, setDraftStyle] = useState(extras.travelStyle);
  const [draftBio, setDraftBio] = useState(extras.bio);
  const [draftColor, setDraftColor] = useState(extras.avatarColor);

  // Signed-out login state
  const [signInEmail, setSignInEmail] = useState(profile.email || "");
  const [signInPassword, setSignInPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState("");

  useEffect(() => {
    return () => {
      if (tabExitTimerRef.current) clearTimeout(tabExitTimerRef.current);
      if (tabEnterTimerRef.current) clearTimeout(tabEnterTimerRef.current);
    };
  }, []);

  const syncTabPill = useCallback(() => {
    const activeBtn = tabBtnRefs.current[activeTab];
    if (!activeBtn || activeBtn.offsetWidth === 0) return;
    const isInit = pillInitRef.current;
    setPillStyle({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: isInit,
    });
    if (!isInit) {
      pillInitRef.current = true;
      requestAnimationFrame(() => {
        setPillStyle((prev) => (prev.ready ? prev : { ...prev, ready: true }));
      });
    }
  }, [activeTab]);

  useLayoutEffect(() => {
    syncTabPill();
  }, [syncTabPill, workspace.friendRequests.length, workspace.friends.length]);

  useEffect(() => {
    const el = tabBarRef.current;
    if (!el || typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", syncTabPill);
      return () => window.removeEventListener("resize", syncTabPill);
    }
    const ro = new ResizeObserver(syncTabPill);
    ro.observe(el);
    return () => ro.disconnect();
  }, [syncTabPill]);

  function runTabBodyTransition(dir: 1 | -1, applyNext: () => void) {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      applyNext();
      return;
    }

    if (tabExitTimerRef.current) clearTimeout(tabExitTimerRef.current);
    if (tabEnterTimerRef.current) clearTimeout(tabEnterTimerRef.current);

    setTabTransitionClass(dir >= 0 ? "subtab-exit-left" : "subtab-exit-right");
    tabExitTimerRef.current = setTimeout(() => {
      applyNext();
      setTabTransitionClass(
        dir >= 0 ? "subtab-enter-right" : "subtab-enter-left",
      );
      tabEnterTimerRef.current = setTimeout(() => {
        setTabTransitionClass("");
      }, 360);
    }, 155);
  }

  function handleSwitchTab(nextTab: AccountTab) {
    if (activeTab === nextTab && !editingProfile) return;
    const dir: 1 | -1 =
      ACCOUNT_TAB_ORDER.indexOf(nextTab) >= ACCOUNT_TAB_ORDER.indexOf(activeTab)
        ? 1
        : -1;
    runTabBodyTransition(dir, () => {
      setActiveTab(nextTab);
      setEditingProfile(false);
    });
  }

  function handleOpenEditProfile(open: boolean) {
    if (open) {
      setDraftName(resolvedName);
      setDraftHandle(extras.handle);
      setDraftEmail(resolvedEmail);
      setDraftPhone(extras.phone);
      setDraftCity(extras.homeCity);
      setDraftStyle(extras.travelStyle);
      setDraftBio(extras.bio);
      setDraftColor(extras.avatarColor);
    }
    const dir: 1 | -1 = activeTab !== "profile" ? -1 : open ? 1 : -1;
    runTabBodyTransition(dir, () => {
      setActiveTab("profile");
      setEditingProfile(open);
    });
  }

  function handleSaveProfileChanges(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleanedName = draftName.trim() || resolvedName;
    let cleanedHandle = draftHandle.trim() || extras.handle;
    if (cleanedHandle && !cleanedHandle.startsWith("@")) {
      cleanedHandle = `@${cleanedHandle}`;
    }

    onUpdateWorkspace((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        name: cleanedName,
        handle: cleanedHandle,
        email: draftEmail.trim() || resolvedEmail,
        phone: draftPhone.trim(),
        homeCity: draftCity || prev.profile.homeCity,
        travelStyle: draftStyle.trim(),
        bio: draftBio.trim(),
        avatarColor: draftColor,
      },
    }));

    handleOpenEditProfile(false);
    onToast("Profile updated");
  }

  function collapseRowAndRun(rowId: string, action: () => void) {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      action();
      return;
    }
    setCollapsingIds((prev) => ({ ...prev, [rowId]: true }));
    setTimeout(() => {
      action();
      setCollapsingIds((prev) => {
        const next = { ...prev };
        delete next[rowId];
        return next;
      });
    }, 220);
  }

  function handleAcceptFriendRequest(id: string) {
    collapseRowAndRun(id, () => {
      const req = workspace.friendRequests.find((r) => r.id === id);
      if (!req) return;
      onUpdateWorkspace((prev) => ({
        ...prev,
        friendRequests: prev.friendRequests.filter((r) => r.id !== id),
        friends: [
          {
            id: `fr-${Date.now()}`,
            name: req.name,
            handle: req.handle,
            initials: req.initials,
            color: req.color,
            homeCity: req.homeCity,
            sharedTrips: 0,
            status: "friend",
            lastTrip: "",
          },
          ...prev.friends,
        ],
      }));
      onToast(`${req.name} added to your friends`);
    });
  }

  function handleDeclineFriendRequest(id: string) {
    collapseRowAndRun(id, () => {
      onUpdateWorkspace((prev) => ({
        ...prev,
        friendRequests: prev.friendRequests.filter((r) => r.id !== id),
      }));
    });
  }

  function handleSimulateFriendAccept(id: string) {
    collapseRowAndRun(id, () => {
      const fr = workspace.friends.find((f) => f.id === id);
      if (!fr) return;
      onUpdateWorkspace((prev) => ({
        ...prev,
        friends: prev.friends.map((f) =>
          f.id === id ? { ...f, status: "friend" } : f,
        ),
      }));
      onToast(`${fr.name} accepted`);
    });
  }

  function handleRemoveFriend(id: string) {
    collapseRowAndRun(id, () => {
      onUpdateWorkspace((prev) => ({
        ...prev,
        friends: prev.friends.filter((f) => f.id !== id),
      }));
      onToast("Friend removed");
    });
  }

  function handleTogglePref(key: keyof AccountNotificationPrefs) {
    const nextVal = !extras.prefs[key];
    onUpdateWorkspace((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        prefs: {
          ...prev.profile.prefs,
          [key]: nextVal,
        },
      },
    }));
    onToast(nextVal ? "Setting turned on" : "Setting turned off");
  }

  async function handleSignInSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedEmail = signInEmail.trim();
    if (!trimmedEmail || !signInPassword) {
      setAuthNotice("Enter both your email address and password.");
      return;
    }

    setAuthBusy(true);
    setAuthNotice("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          password: signInPassword,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        message?: string;
      };
      if (!response.ok) {
        throw new Error(payload.message || "Unable to sign in right now.");
      }

      onUpdateWorkspace((prev) => ({
        ...prev,
        loggedOutLocally: false,
        profile: {
          ...prev.profile,
          email: trimmedEmail,
        },
      }));
      await onProfileRefresh();
      setSignInPassword("");
      onToast(`Welcome back, ${resolvedName.split(" ")[0]}!`);
    } catch (err) {
      setAuthNotice(
        err instanceof Error ? err.message : "Unable to sign in right now.",
      );
    } finally {
      setAuthBusy(false);
    }
  }

  function handleContinueLocalSession() {
    onUpdateWorkspace((prev) => ({
      ...prev,
      loggedOutLocally: false,
    }));
    setActiveTab("profile");
    onToast(`Welcome back, ${resolvedName.split(" ")[0]}!`);
  }

  // Signed-out card view (when logged out locally or unauthenticated & explicitly signed out)
  if (workspace.loggedOutLocally) {
    return (
      <div className="tb-signed-out-wrap view-enter">
        <div className="card-tactile rounded-3xl overflow-hidden shadow-lg">
          <div className="relative bg-hero tb-signed-out-hero text-center text-[#F6F2EB] overflow-hidden">
            <div className="relative">
              <div className="tb-signed-out-logo shadow-md">
                <TripBuddyLogoSvg className="w-9 h-9" />
              </div>
              <h1 className="font-serif-display text-2xl sm:text-3xl font-bold m-0">
                Welcome back
              </h1>
              <p className="text-xs sm:text-sm text-white/75 mt-1 mb-0">
                Sign in to see your trips, friends, and preferences.
              </p>
            </div>
          </div>

          <div className="p-6 space-y-4">
            <form onSubmit={handleSignInSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="tb-acc-signin-email"
                  className="block text-11 font-semibold text-secondary mb-1"
                >
                  Email
                </label>
                <input
                  id="tb-acc-signin-email"
                  type="email"
                  required
                  value={signInEmail}
                  onChange={(e) => setSignInEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-tactile w-full tb-acc-input rounded-xl px-3.5 text-sm"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="tb-acc-signin-pass"
                    className="block text-11 font-semibold text-secondary"
                  >
                    Password
                  </label>
                  <Link
                    href="/password-reset"
                    className="text-11 font-bold text-accent hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  id="tb-acc-signin-pass"
                  type="password"
                  required
                  value={signInPassword}
                  onChange={(e) => setSignInPassword(e.target.value)}
                  placeholder="Enter password"
                  className="input-tactile w-full tb-acc-input rounded-xl px-3.5 text-sm"
                />
              </div>

              {authNotice && (
                <div className="p-3 rounded-xl bg-amber-soft text-amber text-xs font-semibold">
                  {authNotice}
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="btn-primary btn-sheen w-full tb-acc-pill-cta rounded-full text-sm font-bold flex items-center justify-center gap-2"
              >
                <LogInIcon className="w-4 h-4" />
                <span>{authBusy ? "Signing In..." : "Sign In"}</span>
              </button>
            </form>

            <div className="tb-acc-or-divider">
              <span className="tb-acc-or-line" />
              <span className="text-10 font-semibold uppercase text-muted">
                or
              </span>
              <span className="tb-acc-or-line" />
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleContinueLocalSession}
                className="chip-press w-full tb-acc-secondary-btn rounded-full bg-subtle border border-warm hover:border-strong text-xs font-bold text-primary"
              >
                Continue as {resolvedName}
              </button>
              <Link
                href="/signup"
                className="chip-press w-full tb-acc-secondary-btn rounded-full bg-canvas border border-warm hover:border-strong text-xs font-bold text-secondary flex items-center justify-center"
              >
                Create New TripBuddy Account
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const curr = getCurrencyConfig(currency);
  const acceptedFriends = workspace.friends.filter((f) => f.status === "friend");
  const pendingInvites = workspace.friends.filter((f) => f.status === "pending");
  const postedReviewsCount = reviews.filter(
    (r) =>
      r.author === "You" ||
      r.author.toLowerCase() === resolvedName.toLowerCase(),
  ).length;

  const headerAvatarColor = editingProfile ? draftColor : extras.avatarColor;
  const headerInitials = editingProfile
    ? getInitials(draftName || resolvedName)
    : resolvedInitials;

  const styleTags = parseStyleTags(
    profile.travelPreferences?.interests?.length
      ? profile.travelPreferences.interests.join(", ")
      : extras.travelStyle,
  );

  const q = friendSearch.trim().toLowerCase();
  const filteredFriends = acceptedFriends.filter(
    (f) =>
      !q ||
      f.name.toLowerCase().includes(q) ||
      f.handle.toLowerCase().includes(q) ||
      f.homeCity.toLowerCase().includes(q),
  );

  const tripShortName = activeTrip.destination.split(",")[0] || "Trip";

  const tabs: {
    id: AccountTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
    alert?: boolean;
  }[] = [
    { id: "profile", label: "Profile", icon: <UserIcon className="w-3.5 h-3.5" /> },
    {
      id: "friends",
      label: "Friends",
      icon: <UsersIcon className="w-3.5 h-3.5" />,
      count: workspace.friendRequests.length || acceptedFriends.length,
      alert: workspace.friendRequests.length > 0,
    },
    {
      id: "preferences",
      label: "Settings",
      icon: <ShieldIcon className="w-3.5 h-3.5" />,
    },
  ];

  const personalRows = [
    {
      id: "email",
      icon: <MailIcon className="w-4 h-4" />,
      label: "Email",
      value: profile.authenticated ? resolvedEmail : extras.email || "Guest workspace",
      badge: profile.authenticated ? "Verified" : undefined,
      mono: false,
    },
    {
      id: "phone",
      icon: <PhoneIcon className="w-4 h-4" />,
      label: "Phone",
      value: extras.phone || "Not added",
      mono: true,
    },
    {
      id: "city",
      icon: <PinIcon className="w-4 h-4" />,
      label: "Home City",
      value: resolvedHomeCity.label,
      mono: false,
    },
    {
      id: "currency",
      icon: <GlobeIcon className="w-4 h-4" />,
      label: "Currency",
      value: `${curr.flag} ${curr.code}`,
      actionLabel: "Change",
      onAction: onOpenCurrencyModal,
      mono: false,
    },
  ];

  const prefSwitches: {
    key: keyof AccountNotificationPrefs;
    title: string;
    desc: string;
  }[] = [
    {
      key: "emailNotifs",
      title: "Itinerary & flight alerts",
      desc: "Trip summaries and fare-drop updates via email.",
    },
    {
      key: "splitReminders",
      title: "Expense settlement nudges",
      desc: "Gentle reminders for unsettled group balances.",
    },
    {
      key: "publicProfile",
      title: "Public traveler profile",
      desc: "Show your published reviews on Explore.",
    },
  ];

  return (
    <div className="tb-acc-shell view-enter space-y-5">
      {/* Persistent Account Profile Header Card */}
      <section className="rounded-3xl overflow-hidden shadow-lg border border-warm bg-surface">
        <div className="relative bg-hero tb-acc-hero text-[#F6F2EB] overflow-hidden">
          {/* Ambient Compass, Arc & Gently Drifting Plane */}
          <svg
            viewBox="0 0 820 220"
            preserveAspectRatio="xMaxYMid slice"
            className="tb-acc-hero-svg"
            aria-hidden="true"
          >
            <circle
              cx="715"
              cy="95"
              r="92"
              fill="none"
              stroke="#F6F2EB"
              strokeOpacity="0.06"
              strokeWidth="1.2"
            />
            <circle
              cx="715"
              cy="95"
              r="64"
              fill="none"
              stroke="#F6F2EB"
              strokeOpacity="0.06"
              strokeWidth="1"
              strokeDasharray="4 5"
            />
            <circle
              cx="715"
              cy="95"
              r="34"
              fill="#EA6542"
              className="hero-compass-breath"
            />
            <path
              d="M-20 175 Q 240 60 510 132 T 830 58"
              fill="none"
              stroke="#F6F2EB"
              strokeOpacity="0.14"
              strokeWidth="1.4"
              strokeDasharray="5 7"
              className="hero-arc-flow"
            />
            <g className="hero-plane-drift">
              <path d="M510 132 l18 -9 l-7 15 l-3 -5 z" fill="#F6F2EB" />
            </g>
          </svg>

          {/* Identity Header Row */}
          <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative shrink-0">
                <div
                  className="avatar-smooth tb-acc-avatar shadow-lg"
                  style={{ backgroundColor: headerAvatarColor }}
                >
                  {headerInitials}
                </div>
                {profile.authenticated && (
                  <span
                    className="tb-acc-verified-dot"
                    title="Verified TripBuddy Account"
                    aria-hidden="true"
                  >
                    <CheckIcon className="w-3 h-3" />
                  </span>
                )}
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-serif-display tb-acc-hero-name truncate m-0">
                    {resolvedName}
                  </h1>
                  {!profile.authenticated && (
                    <span className="text-10 font-mono-num px-2 py-0.5 rounded-full bg-white/15 border border-white/20 text-white">
                      Guest
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-white/75 font-mono-num truncate m-0 mt-0.5">
                  {extras.handle} · {resolvedHomeCity.label.split("(")[0].trim()}
                </p>
                {extras.bio && (
                  <p className="text-xs text-white/65 mt-1.5 mb-0 tb-line-clamp-1 max-w-md">
                    {extras.bio}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleOpenEditProfile(true)}
              className="chip-press tb-acc-hero-edit-btn self-start sm:self-center shrink-0"
            >
              <EditIcon className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
          </div>

          {/* Profile Summary Stats */}
          <div className="relative tb-acc-hero-stats">
            <button
              type="button"
              onClick={onSwitchToTrips}
              className="chip-press tb-acc-stat-btn"
            >
              <div className="font-mono-num text-base sm:text-lg font-bold">
                {trips.length}
              </div>
              <div className="tb-acc-stat-label">Trips</div>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab("friends")}
              className="chip-press tb-acc-stat-btn"
            >
              <div className="font-mono-num text-base sm:text-lg font-bold">
                {acceptedFriends.length}
              </div>
              <div className="tb-acc-stat-label">Friends</div>
            </button>
            <button
              type="button"
              onClick={onSwitchToCommunity}
              className="chip-press tb-acc-stat-btn"
            >
              <div className="font-mono-num text-base sm:text-lg font-bold">
                {postedReviewsCount}
              </div>
              <div className="tb-acc-stat-label">Reviews</div>
            </button>
            <div className="tb-acc-stat-static">
              <div className="font-mono-num text-xs sm:text-sm font-bold mt-1 truncate">
                {extras.memberSince}
              </div>
              <div className="tb-acc-stat-label">Joined</div>
            </div>
          </div>
        </div>

        {/* 3-Tab Segmented Switcher with Physically Sliding Pill Indicator */}
        <div className="tb-acc-tabbar-wrap bg-surface border-t border-warm">
          <div
            ref={tabBarRef}
            role="tablist"
            aria-label="Account sections"
            className="tb-acc-tabbar bg-subtle border border-warm"
          >
            <div
              aria-hidden="true"
              className={`tab-pill-indicator tb-acc-tab-pill bg-surface border border-warm shadow-xs ${
                pillStyle.ready ? "is-ready" : ""
              }`}
              style={{
                width: pillStyle.width,
                transform: `translate3d(${pillStyle.left}px, 0, 0)`,
              }}
            />
            {tabs.map((t) => {
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabBtnRefs.current[t.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSwitchTab(t.id)}
                  className={`acc-tab-btn chip-press ${isActive ? "is-active" : ""}`}
                >
                  <span className="hidden sm:inline-flex">{t.icon}</span>
                  <span>{t.label}</span>
                  {t.count !== undefined && (
                    <span
                      className={`text-10 font-mono-num px-1.5 py-0.5 rounded-full tb-acc-count-pill ${
                        t.alert ? "tb-acc-badge-alert" : "bg-subtle text-secondary"
                      }`}
                    >
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Swappable Tab Body (keeps Header & SVG alive) */}
      <div className={`tb-acc-tab-body ${tabTransitionClass}`}>
        {activeTab === "profile" && editingProfile && (
          <form
            onSubmit={handleSaveProfileChanges}
            className="card-tactile rounded-3xl overflow-hidden stagger-child"
            style={{ "--i": 0 } as CSSProperties}
          >
            <div className="px-5 py-4 sm:px-6 border-b border-warm flex items-center justify-between">
              <div>
                <h2 className="font-serif-display text-lg font-bold text-primary m-0">
                  Edit Profile
                </h2>
                <p className="text-xs text-muted m-0 mt-0.5">
                  Update how you appear on trips, reviews, and group plans.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleOpenEditProfile(false)}
                className="chip-press tb-acc-circle-icon-btn bg-subtle text-secondary hover:text-primary"
                aria-label="Close edit profile"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              {/* Avatar Color Swatch Picker */}
              <div className="flex flex-wrap items-center gap-4 pb-5 border-b border-warm">
                <div
                  className="avatar-smooth tb-acc-avatar-preview shadow-md"
                  style={{ backgroundColor: draftColor }}
                >
                  {getInitials(draftName || resolvedName)}
                </div>
                <div className="space-y-2">
                  <div className="text-11 font-bold uppercase tracking-wider text-muted">
                    Profile Color
                  </div>
                  <div className="flex items-center gap-2.5">
                    {ACCOUNT_AVATAR_SWATCHES.map((swatch) => {
                      const isActive = swatch === draftColor;
                      return (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => setDraftColor(swatch)}
                          className={`tb-acc-swatch-btn chip-press ${
                            isActive ? "is-active" : ""
                          }`}
                          style={{ backgroundColor: swatch }}
                          aria-label={`Select profile color ${swatch}`}
                          aria-pressed={isActive}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Profile Fields */}
              <div className="tb-acc-edit-grid">
                <div>
                  <label
                    htmlFor="tb-prof-name"
                    className="block text-11 font-semibold text-secondary mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    id="tb-prof-name"
                    required
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="input-tactile w-full tb-acc-input rounded-xl px-3.5 text-sm font-medium"
                  />
                </div>
                <div>
                  <label
                    htmlFor="tb-prof-handle"
                    className="block text-11 font-semibold text-secondary mb-1"
                  >
                    Username
                  </label>
                  <input
                    id="tb-prof-handle"
                    required
                    value={draftHandle}
                    onChange={(e) => setDraftHandle(e.target.value)}
                    className="input-tactile w-full tb-acc-input rounded-xl px-3.5 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label
                    htmlFor="tb-prof-email"
                    className="block text-11 font-semibold text-secondary mb-1"
                  >
                    Email
                  </label>
                  <input
                    id="tb-prof-email"
                    type="email"
                    required
                    value={draftEmail}
                    onChange={(e) => setDraftEmail(e.target.value)}
                    className="input-tactile w-full tb-acc-input rounded-xl px-3.5 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="tb-prof-phone"
                    className="block text-11 font-semibold text-secondary mb-1"
                  >
                    Phone
                  </label>
                  <input
                    id="tb-prof-phone"
                    type="tel"
                    value={draftPhone}
                    onChange={(e) => setDraftPhone(e.target.value)}
                    placeholder="+91 98201 44510"
                    className="input-tactile w-full tb-acc-input rounded-xl px-3.5 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label
                    htmlFor="tb-prof-city"
                    className="block text-11 font-semibold text-secondary mb-1"
                  >
                    Home City
                  </label>
                  <select
                    id="tb-prof-city"
                    value={draftCity}
                    onChange={(e) => setDraftCity(e.target.value)}
                    className="input-tactile w-full tb-acc-input rounded-xl px-3 text-sm"
                  >
                    {ACCOUNT_HOME_CITIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="tb-prof-style"
                    className="block text-11 font-semibold text-secondary mb-1"
                  >
                    Travel Interests (separate with commas)
                  </label>
                  <input
                    id="tb-prof-style"
                    value={draftStyle}
                    onChange={(e) => setDraftStyle(e.target.value)}
                    className="input-tactile w-full tb-acc-input rounded-xl px-3.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="tb-prof-bio"
                  className="block text-11 font-semibold text-secondary mb-1"
                >
                  Short Bio
                </label>
                <textarea
                  id="tb-prof-bio"
                  rows={2}
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 sm:px-6 bg-canvas border-t border-warm flex flex-col-reverse sm:flex-row justify-end gap-2">
              <button
                type="button"
                onClick={() => handleOpenEditProfile(false)}
                className="chip-press tb-acc-action-btn rounded-xl bg-surface border border-warm text-xs font-bold text-primary"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary btn-sheen tb-acc-action-btn rounded-xl text-xs font-bold px-6"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}

        {activeTab === "profile" && !editingProfile && (
          <div className="tb-acc-profile-grid">
            {/* Personal Details Card */}
            <div
              className="tb-acc-col-left card-tactile rounded-3xl overflow-hidden stagger-child"
              style={{ "--i": 0 } as CSSProperties}
            >
              <div className="px-5 py-4 sm:px-6 flex items-center justify-between border-b border-warm">
                <h2 className="font-serif-display text-lg font-bold text-primary m-0">
                  Personal Details
                </h2>
                <button
                  type="button"
                  onClick={() => handleOpenEditProfile(true)}
                  className="chip-press tb-acc-pill-sm bg-subtle border border-warm hover:border-strong text-xs font-semibold text-primary flex items-center gap-1.5"
                >
                  <EditIcon className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              </div>

              <div className="divide-y px-5 sm:px-6">
                {personalRows.map((row) => (
                  <div
                    key={row.id}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="tb-acc-row-icon bg-canvas border border-warm text-secondary">
                        {row.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="text-11 text-muted">{row.label}</div>
                        <div
                          className={`text-sm font-semibold text-primary truncate ${
                            row.mono ? "font-mono-num" : ""
                          }`}
                        >
                          {row.value}
                        </div>
                      </div>
                    </div>

                    {row.badge && (
                      <span className="shrink-0 text-10 font-semibold px-2 py-0.5 rounded-full bg-teal-soft text-teal inline-flex items-center gap-1">
                        <CheckIcon className="w-3 h-3" />
                        <span>{row.badge}</span>
                      </span>
                    )}

                    {row.onAction && (
                      <button
                        type="button"
                        onClick={row.onAction}
                        className="shrink-0 text-xs font-bold text-accent hover:underline flex items-center gap-0.5 bg-transparent border-0 p-0"
                      >
                        <span>{row.actionLabel}</span>
                        <span className="row-chevron inline-flex">
                          <ChevronRightIcon className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {extras.bio && (
                <div className="px-5 py-4 sm:px-6 bg-canvas border-t border-warm">
                  <div className="text-11 text-muted mb-1">About</div>
                  <p className="text-xs sm:text-sm text-secondary leading-relaxed m-0">
                    {extras.bio}
                  </p>
                </div>
              )}
            </div>

            {/* Travel Style & Account Actions Column */}
            <div className="tb-acc-col-right space-y-4">
              <div
                className="card-tactile rounded-3xl p-5 sm:p-6 space-y-4 stagger-child"
                style={{ "--i": 1 } as CSSProperties}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-serif-display text-lg font-bold text-primary m-0">
                    Travel Style
                  </h3>
                  <span className="font-mono-num text-11 font-semibold px-2 py-0.5 rounded-full bg-subtle border border-warm text-muted">
                    {resolvedHomeCity.code}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(styleTags.length ? styleTags : ["Balanced Explorer"]).map(
                    (tag) => (
                      <span
                        key={tag}
                        className="px-3 py-1.5 rounded-full text-xs font-semibold bg-canvas border border-warm text-primary"
                      >
                        {tag}
                      </span>
                    ),
                  )}
                </div>

                <div className="pt-3 border-t border-warm space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-secondary">Your journeys</span>
                    <button
                      type="button"
                      onClick={onSwitchToTrips}
                      className="font-bold text-accent hover:underline flex items-center gap-0.5 bg-transparent border-0 p-0"
                    >
                      <span>View My Trips</span>
                      <span className="row-chevron inline-flex">
                        <ChevronRightIcon className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  </div>

                  {profile.authenticated && (
                    <div className="flex items-center justify-between">
                      <span className="text-secondary">Account security</span>
                      <Link
                        href="/account-settings"
                        className="font-bold text-accent hover:underline flex items-center gap-0.5"
                      >
                        <span>Security Settings</span>
                        <span className="row-chevron inline-flex">
                          <ChevronRightIcon className="w-3.5 h-3.5" />
                        </span>
                      </Link>
                    </div>
                  )}
                </div>
              </div>

              {profile.authenticated ? (
                <button
                  type="button"
                  onClick={onOpenLogoutModal}
                  className="btn-danger-soft stagger-child w-full tb-acc-danger-row rounded-2xl border text-xs sm:text-sm font-bold flex items-center justify-between"
                  style={{ "--i": 2 } as CSSProperties}
                >
                  <span className="flex items-center gap-2.5">
                    <LogOutIcon className="w-4 h-4" />
                    <span>Log out</span>
                  </span>
                  <span className="row-chevron inline-flex">
                    <ChevronRightIcon className="w-3.5 h-3.5" />
                  </span>
                </button>
              ) : (
                <div
                  className="card-tactile rounded-2xl p-4 space-y-2.5 stagger-child"
                  style={{ "--i": 2 } as CSSProperties}
                >
                  <div className="text-xs text-secondary">
                    Sign in or register to sync your Travel DNA and security
                    controls across devices.
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateWorkspace((prev) => ({
                          ...prev,
                          loggedOutLocally: true,
                        }))
                      }
                      className="btn-primary btn-sheen px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <LogInIcon className="w-3.5 h-3.5" />
                      <span>Sign In</span>
                    </button>
                    <Link
                      href="/signup"
                      className="chip-press px-4 py-2 rounded-full bg-subtle border border-warm hover:border-strong text-xs font-bold text-primary inline-flex items-center"
                    >
                      Create Account
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "friends" && (
          <div className="space-y-5">
            {/* Header + Search + Add Trigger */}
            <div
              className="stagger-child flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{ "--i": 0 } as CSSProperties}
            >
              <div>
                <h2 className="font-serif-display text-xl font-bold text-primary m-0">
                  Your Friends
                </h2>
                <p className="text-xs text-secondary m-0 mt-0.5">
                  {acceptedFriends.length} friends ready to join your trips and
                  split costs.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative tb-acc-search-wrap">
                  <span className="tb-acc-search-icon text-muted pointer-events-none">
                    <SearchIcon className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="text"
                    value={friendSearch}
                    onChange={(e) => setFriendSearch(e.target.value)}
                    placeholder="Search friends…"
                    aria-label="Search friends"
                    className="input-tactile w-full tb-acc-search-input rounded-full text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={onOpenAddFriendModal}
                  className="btn-primary btn-sheen chip-press shrink-0 tb-acc-add-friend-btn rounded-full text-xs font-bold flex items-center gap-1.5"
                >
                  <UserPlusIcon className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            {/* Incoming Requests Card */}
            {workspace.friendRequests.length > 0 && (
              <div
                className="stagger-child card-tactile rounded-3xl overflow-hidden"
                style={{ "--i": 1 } as CSSProperties}
              >
                <div className="px-5 py-3 border-b border-warm flex items-center justify-between bg-canvas">
                  <span className="text-xs font-bold text-primary">
                    Friend Requests
                  </span>
                  <span className="text-10 font-mono-num font-bold px-2 py-0.5 rounded-full tb-acc-badge-alert">
                    {workspace.friendRequests.length}
                  </span>
                </div>
                <div className="divide-y px-5">
                  {workspace.friendRequests.map((req) => (
                    <div
                      key={req.id}
                      className={`py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        collapsingIds[req.id] ? "row-collapsing" : ""
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="tb-acc-req-avatar shrink-0"
                          style={{ backgroundColor: req.color }}
                        >
                          {req.initials}
                        </span>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-primary truncate">
                            {req.name}
                          </div>
                          <div className="text-11 text-muted">
                            {req.homeCity} · {req.mutualFriends} mutual
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAcceptFriendRequest(req.id)}
                          className="chip-press tb-acc-req-accept btn-primary rounded-full text-xs font-bold"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeclineFriendRequest(req.id)}
                          className="chip-press tb-acc-req-ignore rounded-full bg-subtle border border-warm text-xs font-semibold text-secondary hover:text-primary"
                        >
                          Ignore
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Accepted Friends Grid */}
            {filteredFriends.length === 0 ? (
              <div
                className="card-tactile stagger-child rounded-2xl p-8 text-center text-sm text-secondary"
                style={{ "--i": 0 } as CSSProperties}
              >
                No friends match &ldquo;{friendSearch}&rdquo;.
              </div>
            ) : (
              <div className="tb-acc-friends-grid">
                {filteredFriends.map((fr, idx) => {
                  const firstName = fr.name.split(" ")[0] ?? fr.name;
                  const inTrip = activeTrip.squad.some(
                    (m) =>
                      m.name.toLowerCase() === firstName.toLowerCase() ||
                      m.name.toLowerCase() === fr.name.toLowerCase(),
                  );
                  return (
                    <div
                      key={fr.id}
                      style={{ "--i": Math.min(idx, 6) } as CSSProperties}
                      className={`stagger-child card-tactile card-interactive rounded-2xl p-4 flex flex-col gap-3.5 ${
                        collapsingIds[fr.id] ? "row-collapsing" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="tb-acc-friend-avatar shrink-0"
                            style={{ backgroundColor: fr.color }}
                          >
                            {fr.initials}
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-primary truncate">
                              {fr.name}
                            </div>
                            <div className="text-11 font-mono-num text-muted truncate">
                              {fr.handle} · {fr.homeCity}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveFriend(fr.id)}
                          className="chip-press tb-acc-trash-btn text-muted hover:text-primary"
                          title={`Remove ${fr.name}`}
                          aria-label={`Remove ${fr.name}`}
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="pt-3 border-t border-warm flex items-center justify-between gap-2">
                        <span className="text-11 text-secondary truncate">
                          {fr.sharedTrips} shared{" "}
                          {fr.sharedTrips === 1 ? "trip" : "trips"}
                        </span>
                        <button
                          type="button"
                          onClick={() => onAddFriendToActiveTrip(fr)}
                          className={`chip-press shrink-0 tb-acc-trip-pill text-11 font-bold flex items-center gap-1 ${
                            inTrip
                              ? "bg-teal-soft text-teal"
                              : "bg-subtle border border-warm text-primary hover:border-strong hover:text-accent"
                          }`}
                        >
                          {inTrip ? (
                            <>
                              <CheckIcon className="w-3 h-3" />
                              <span>In {tripShortName}</span>
                            </>
                          ) : (
                            <span>+ {tripShortName}</span>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Outgoing Pending Invites */}
            {pendingInvites.length > 0 && (
              <div
                className="stagger-child card-tactile rounded-2xl overflow-hidden"
                style={{ "--i": 3 } as CSSProperties}
              >
                <div className="px-5 py-3 border-b border-warm bg-canvas text-11 font-bold uppercase tracking-wider text-muted">
                  Pending Invites ({pendingInvites.length})
                </div>
                <div className="divide-y px-5">
                  {pendingInvites.map((p) => (
                    <div
                      key={p.id}
                      className={`py-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
                        collapsingIds[p.id] ? "row-collapsing" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="tb-acc-pending-avatar shrink-0"
                          style={{ backgroundColor: p.color }}
                        >
                          {p.initials}
                        </span>
                        <div>
                          <div className="font-semibold text-primary">
                            {p.name}
                          </div>
                          <div className="font-mono-num text-11 text-muted">
                            {p.handle} · Invite sent
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleSimulateFriendAccept(p.id)}
                          className="chip-press tb-acc-pending-btn rounded-full bg-teal-soft text-teal font-semibold text-11"
                        >
                          Accept (Demo)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveFriend(p.id)}
                          className="chip-press tb-acc-pending-btn rounded-full bg-subtle text-secondary font-semibold text-11 hover:text-primary"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "preferences" && (
          <div className="space-y-4">
            {/* Display Preferences Card */}
            <div
              className="card-tactile rounded-3xl overflow-hidden stagger-child"
              style={{ "--i": 0 } as CSSProperties}
            >
              <div className="px-5 py-3.5 sm:px-6 border-b border-warm text-xs font-bold uppercase tracking-wider text-muted">
                Preferences
              </div>
              <div className="divide-y px-5 sm:px-6">
                <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-primary">
                      Theme
                    </div>
                    <div className="text-xs text-muted mt-0.5">
                      Choose your reading palette across TripBuddy.
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectTheme("light")}
                      className={`acc-theme-btn chip-press ${
                        theme === "light" ? "is-active" : ""
                      }`}
                    >
                      <span
                        className="tb-theme-swatch"
                        style={{
                          background:
                            "linear-gradient(135deg,#F6F2EB 50%,#11382B 50%)",
                        }}
                      />
                      <span>Warm Linen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectTheme("dark")}
                      className={`acc-theme-btn chip-press ${
                        theme === "dark" ? "is-active" : ""
                      }`}
                    >
                      <span
                        className="tb-theme-swatch"
                        style={{
                          background:
                            "linear-gradient(135deg,#0B1612 50%,#EA6542 50%)",
                        }}
                      />
                      <span>Midnight</span>
                    </button>
                  </div>
                </div>

                <div className="py-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-primary">
                      Currency
                    </div>
                    <div className="text-xs text-muted truncate mt-0.5">
                      {currencyLocationLabel}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenCurrencyModal}
                    className="chip-press tb-acc-pref-chip rounded-full bg-subtle border border-warm hover:border-strong text-xs font-mono-num font-bold text-primary flex items-center gap-1.5"
                  >
                    <span>
                      {curr.flag} {curr.code}
                    </span>
                    <span className="row-chevron inline-flex">
                      <ChevronRightIcon className="w-3.5 h-3.5" />
                    </span>
                  </button>
                </div>

                <div className="py-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-primary">
                      Home city
                    </div>
                    <div className="text-xs text-muted truncate mt-0.5">
                      {resolvedHomeCity.label}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenEditProfile(true)}
                    className="text-xs font-bold text-accent hover:underline flex items-center gap-0.5 bg-transparent border-0 p-0"
                  >
                    <span>Change</span>
                    <span className="row-chevron inline-flex">
                      <ChevronRightIcon className="w-3.5 h-3.5" />
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Notifications & Privacy Toggle Switches */}
            <div
              className="card-tactile rounded-3xl overflow-hidden stagger-child"
              style={{ "--i": 1 } as CSSProperties}
            >
              <div className="px-5 py-3.5 sm:px-6 border-b border-warm text-xs font-bold uppercase tracking-wider text-muted">
                Notifications &amp; Privacy
              </div>
              <div className="divide-y px-5 sm:px-6">
                {prefSwitches.map((item) => {
                  const isOn = Boolean(extras.prefs[item.key]);
                  return (
                    <div
                      key={item.key}
                      className="py-4 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-primary">
                          {item.title}
                        </div>
                        <div className="text-xs text-muted mt-0.5">
                          {item.desc}
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isOn}
                        aria-label={item.title}
                        onClick={() => handleTogglePref(item.key)}
                        className="switch-track tb-switch-track shrink-0"
                        style={{
                          backgroundColor: isOn
                            ? "var(--accent-primary)"
                            : "var(--border-warm)",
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

            {/* AI Chat Session Card */}
            <div
              className="card-tactile rounded-3xl px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 stagger-child"
              style={{ "--i": 2 } as CSSProperties}
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-primary">
                  AI Chat Session
                </div>
                <div className="font-mono-num text-11 text-muted truncate mt-0.5">
                  {threadId || "New conversation ready (no active thread ID yet)"}
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                {threadId && (
                  <button
                    type="button"
                    onClick={() => onCopyThreadId(threadId)}
                    className="chip-press tb-acc-pref-chip rounded-full bg-subtle border border-warm hover:border-strong text-xs font-semibold flex items-center gap-1.5 text-primary"
                  >
                    <CopyIcon className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onResetThread}
                  className="chip-press tb-acc-pref-chip rounded-full bg-subtle border border-warm hover:border-strong text-xs font-semibold text-primary"
                >
                  Start Fresh
                </button>
              </div>
            </div>

            {/* Support & Feedback Shortcuts */}
            <div
              className="card-tactile rounded-3xl px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 stagger-child"
              style={{ "--i": 3 } as CSSProperties}
            >
              <div>
                <div className="text-sm font-semibold text-primary">
                  Feedback &amp; Issue Tracker
                </div>
                <div className="text-xs text-muted mt-0.5">
                  Share experience feedback or report a bug directly to GitHub.
                </div>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onOpenFeedback}
                  className="chip-press tb-acc-pref-chip rounded-full bg-subtle border border-warm hover:border-strong text-xs font-semibold text-primary"
                >
                  Share Feedback
                </button>
                <button
                  type="button"
                  onClick={onOpenReportIssue}
                  className="chip-press tb-acc-pref-chip rounded-full bg-subtle border border-warm hover:border-strong text-xs font-semibold text-primary"
                >
                  Report Issue
                </button>
              </div>
            </div>

            {/* Your Account / Log Out Card */}
            <div
              className="card-tactile rounded-3xl px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 stagger-child"
              style={{ "--i": 4 } as CSSProperties}
            >
              <div>
                <div className="text-sm font-semibold text-primary">
                  Your Account
                </div>
                <div className="text-xs text-muted mt-0.5">
                  {profile.authenticated
                    ? `Signed in as ${resolvedEmail}. Your saved trips stay safe on this device.`
                    : "Browsing in guest workspace. Your saved trips stay safe on this device."}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {profile.authenticated && (
                  <Link
                    href="/account-settings"
                    className="chip-press tb-acc-pref-chip rounded-full bg-subtle border border-warm hover:border-strong text-xs font-bold text-primary inline-flex items-center"
                  >
                    Security Settings
                  </Link>
                )}
                <button
                  type="button"
                  onClick={onOpenLogoutModal}
                  className="btn-danger-soft tb-acc-logout-btn rounded-full border text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <LogOutIcon className="w-4 h-4" />
                  <span>Log Out</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
