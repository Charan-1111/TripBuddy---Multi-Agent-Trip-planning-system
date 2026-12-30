"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AccountFriend,
  AccountTravelPreferences,
  AccountUserProfile,
  AccountWorkspaceState,
  CommunityFilter,
  CommunityGem,
  CommunityReview,
  CurrencyCode,
  ExpenseItem,
  PlannerTab,
  RecommendedPlace,
  StudioTab,
  ThemeMode,
  ToastItem,
  Trip,
  TripsFilter,
  ViewMode,
} from "./types";
import {
  ACCOUNT_AVATAR_SWATCHES,
  INITIAL_COMMUNITY_REVIEWS,
  SAMPLE_DELHI_API_RESPONSE,
  buildTripForDestination,
  createInitialAccountWorkspace,
  createInitialTrips,
  createRefinedStop,
  createSampleDelhiTrip,
  createSquadMember,
  getCurrencyConfig,
} from "./data";
import {
  clearCurrencyPreference,
  loadAccountWorkspace,
  loadCurrencyPreference,
  loadTripsForScope,
  normalizeAccountScope,
  saveAccountWorkspace,
  saveCurrencyPreference,
  saveTripsForScope,
} from "../../utils/conversationStorage";
import { attachCoordsToStop, type GeoCacheHit } from "../../utils/mapGeo";
import { optimizeDayStops } from "../../utils/mapRouting";
import { syncPreferencesToBuilderPatch } from "../../utils/authPreferences";
import {
  buildBuilderPrompt,
  type ClarificationFormValues,
} from "../../utils/travelIntent";
import type { FeedbackCategory } from "../../utils/feedback";
import { useTravelConversation } from "../../hooks/useTravelConversation";
import { TripBuddyLogoSvg } from "./Artwork";
import { Header, MobileBottomNav } from "./Header";
import { DiscoverView, type VisualBuilderState } from "./DiscoverView";
import { TripStudioView } from "./TripStudioView";
import { MyTripsView } from "./MyTripsView";
import { CommunityView } from "./CommunityView";
import { AccountView, getInitials } from "./AccountView";
import { FeedbackModal, type SupportModalMode } from "./FeedbackModal";
import {
  AddFriendModal,
  AddStopModal,
  ApiErrorModal,
  BuildingTripModal,
  CreatePollModal,
  CurrencyModal,
  FlightCompareDrawer,
  LogExpenseModal,
  LogoutModal,
  PublishReviewModal,
  StayCompareDrawer,
  ToastStack,
} from "./Modals";

const INITIAL_BUILDER_STATE: VisualBuilderState = {
  origin: "",
  destination: "",
  tripType: "ROUND_TRIP",
  departureDate: "",
  returnDate: "",
  adults: 2,
  children: 0,
  infants: 0,
  budget: "",
  currency: "INR",
  cabinClass: "",
  travelStyle: "",
  nonStop: false,
  showNote: false,
  note: "",
};

function getInitialFeedbackCategory(
  activeView: ViewMode,
  studioTab: StudioTab,
): FeedbackCategory {
  if (activeView === "discover") return "AI Chat & Clarification";
  if (activeView === "studio") {
    if (studioTab === "bookings") return "Flights & Stays";
    if (studioTab === "collaborate") return "Collaborate & Split";
    if (studioTab === "itinerary") return "Itinerary & Map";
  }
  return "Overall Flow";
}

interface FetchedAccountProfile {
  scope: string;
  name?: string;
  email?: string;
  mobileNumber?: string;
  travelPreferences?: AccountTravelPreferences | null;
}

async function fetchAccountProfile(): Promise<FetchedAccountProfile | null> {
  try {
    const res = await fetch("/api/account/user/details", {
      method: "GET",
      credentials: "same-origin",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      name?: string;
      email?: string;
      mobile_number?: string;
      travel_preferences?: AccountTravelPreferences | null;
    };
    if (data && (data.email || data.name)) {
      const identity = data.email ?? data.name ?? "guest";
      return {
        scope: normalizeAccountScope(identity),
        name: data.name,
        email: data.email,
        mobileNumber: data.mobile_number,
        travelPreferences: data.travel_preferences ?? null,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function TripBuddyStudio({
  accountUser,
}: {
  accountUser?: string;
}) {
  const [fetchedProfile, setFetchedProfile] =
    useState<FetchedAccountProfile | null>(null);
  const [reentryView, setReentryView] = useState<ViewMode>("discover");

  // Detect authenticated user scope if not explicitly passed
  useEffect(() => {
    let cancelled = false;
    void fetchAccountProfile().then((profile) => {
      if (!cancelled && profile) {
        setFetchedProfile(profile);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const isPropAuthenticated = Boolean(accountUser && accountUser !== "Traveler");
  const accountScope = isPropAuthenticated
    ? normalizeAccountScope(accountUser as string)
    : (fetchedProfile?.scope ?? "guest");

  const resolvedName =
    fetchedProfile?.name ??
    (isPropAuthenticated ? (accountUser as string) : "");
  const resolvedEmail = fetchedProfile?.email ?? "";
  const accountProfile: AccountUserProfile = {
    authenticated: Boolean(fetchedProfile || isPropAuthenticated),
    name: resolvedName,
    email: resolvedEmail,
    mobileNumber: fetchedProfile?.mobileNumber,
    travelPreferences: fetchedProfile?.travelPreferences ?? null,
  };

  const handleProfileRefresh = useCallback(async () => {
    setReentryView("account");
    const profile = await fetchAccountProfile();
    if (profile) {
      setFetchedProfile(profile);
    }
  }, []);

  return (
    <TripBuddyStudioWorkspace
      key={accountScope}
      accountScope={accountScope}
      initialView={reentryView}
      accountProfile={accountProfile}
      onProfileRefresh={handleProfileRefresh}
    />
  );
}

function TripBuddyStudioWorkspace({
  accountScope,
  initialView = "discover",
  accountProfile,
  onProfileRefresh,
}: {
  accountScope: string;
  initialView?: ViewMode;
  accountProfile: AccountUserProfile;
  onProfileRefresh: () => Promise<void>;
}) {
  const defaultUserName = accountProfile.name;
  const defaultUserEmail = accountProfile.email;
  const [trips, setTrips] = useState<Trip[]>(() => createInitialTrips());
  const [activeTripId, setActiveTripId] = useState<string>("trip-goa-up");
  const tripsHydratedRef = useRef(false);
  const [activeView, setActiveView] = useState<ViewMode>(initialView);
  const [navIndicatorView, setNavIndicatorView] = useState<ViewMode>(initialView);
  const [viewStage, setViewStage] = useState<"idle" | "exiting" | "entering">(
    "idle",
  );
  const [viewDir, setViewDir] = useState<1 | -1>(1);
  const viewExitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const viewEnterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navIndicatorViewRef = useRef<ViewMode>(initialView);

  useEffect(() => {
    return () => {
      if (viewExitTimerRef.current) clearTimeout(viewExitTimerRef.current);
      if (viewEnterTimerRef.current) clearTimeout(viewEnterTimerRef.current);
    };
  }, []);

  const switchViewSmooth = useCallback((nextView: ViewMode) => {
    const order: ViewMode[] = [
      "discover",
      "studio",
      "trips",
      "community",
      "account",
    ];
    const currentNav = navIndicatorViewRef.current;

    if (
      currentNav === nextView &&
      !viewExitTimerRef.current &&
      !viewEnterTimerRef.current
    ) {
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }

    if (viewExitTimerRef.current) {
      clearTimeout(viewExitTimerRef.current);
      viewExitTimerRef.current = null;
    }
    if (viewEnterTimerRef.current) {
      clearTimeout(viewEnterTimerRef.current);
      viewEnterTimerRef.current = null;
    }

    const dir: 1 | -1 =
      order.indexOf(nextView) >= order.indexOf(currentNav) ? 1 : -1;
    navIndicatorViewRef.current = nextView;
    setNavIndicatorView(nextView);
    setViewDir(dir);

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion || typeof window === "undefined") {
      setActiveView(nextView);
      setViewStage("idle");
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
      return;
    }

    setViewStage("exiting");
    viewExitTimerRef.current = setTimeout(() => {
      viewExitTimerRef.current = null;
      window.scrollTo({ top: 0, behavior: "auto" });
      setActiveView(nextView);
      setViewStage("entering");
      viewEnterTimerRef.current = setTimeout(() => {
        viewEnterTimerRef.current = null;
        setViewStage("idle");
      }, 270);
    }, 145);
  }, []);
  const [studioTab, setStudioTab] = useState<StudioTab>("itinerary");
  const [plannerTab, setPlannerTab] = useState<PlannerTab>("chat");
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [selectedStopId, setSelectedStopId] = useState("");
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [currency, setCurrency] = useState<CurrencyCode>("INR");

  // Visual Trip Builder state (no fake defaults)
  const [builder, setBuilder] = useState<VisualBuilderState>(
    INITIAL_BUILDER_STATE,
  );

  // Explicit Geolocation state
  const [sharedCoords, setSharedCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [locationNotice, setLocationNotice] = useState("");

  // Chat input state
  const [chatInput, setChatInput] = useState("");

  // Filters
  const [tripsFilter, setTripsFilter] = useState<TripsFilter>("all");
  const [communityFilter, setCommunityFilter] = useState<CommunityFilter>("All");
  const [communitySearch, setCommunitySearch] = useState("");
  const [reviews, setReviews] = useState<CommunityReview[]>(
    INITIAL_COMMUNITY_REVIEWS,
  );

  // Overlays & Modals
  const [showBuilderOverlay, setShowBuilderOverlay] = useState(false);
  const [builderOverlayPrompt, setBuilderOverlayPrompt] = useState("");
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [showAddStopModal, setShowAddStopModal] = useState(false);
  const [showCreatePollModal, setShowCreatePollModal] = useState(false);
  const [showLogExpenseModal, setShowLogExpenseModal] = useState(false);
  const [reviewModalDest, setReviewModalDest] = useState<string | null>(null);
  const [showFlightDrawer, setShowFlightDrawer] = useState(false);
  const [showStayDrawer, setShowStayDrawer] = useState(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [showAddFriendModal, setShowAddFriendModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [currencyLocationLabel, setCurrencyLocationLabel] = useState(
    "Auto-detected from India (Asia/Kolkata)",
  );
  const [accountWorkspace, setAccountWorkspace] =
    useState<AccountWorkspaceState>(() =>
      createInitialAccountWorkspace(accountProfile),
    );
  const accountHydratedRef = useRef(false);
  const [supportModalMode, setSupportModalMode] =
    useState<SupportModalMode | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const builderDestRef = useRef<HTMLInputElement | null>(null);

  const activeTrip = trips.find((t) => t.id === activeTripId) ?? trips[0];

  const addToast = useCallback((message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const handleTripCompleted = useCallback((trip: Trip, openStudio: boolean) => {
    setTrips((prev) => {
      const idx = prev.findIndex(
        (t) =>
          t.id === trip.id ||
          (Boolean(trip.threadId) && t.threadId === trip.threadId),
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = trip;
        return next;
      }
      return [trip, ...prev];
    });
    setActiveTripId(trip.id);
    setActiveDayIndex(0);
    setSelectedStopId(trip.days[0]?.stops[0]?.id ?? "");
    setShowBuilderOverlay(false);

    if (openStudio) {
      setStudioTab("itinerary");
      switchViewSmooth("studio");
    }
  }, [switchViewSmooth]);

  const handleTripIncomplete = useCallback((partialTrip: Trip) => {
    setTrips((prev) => {
      const idx = prev.findIndex(
        (t) =>
          t.id === partialTrip.id ||
          (Boolean(partialTrip.threadId) && t.threadId === partialTrip.threadId),
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = partialTrip;
        return next;
      }
      return [partialTrip, ...prev];
    });
    setActiveTripId(partialTrip.id);
    setActiveDayIndex(0);
    setSelectedStopId(partialTrip.days[0]?.stops[0]?.id ?? "");
  }, []);

  const {
    conversation,
    inspector,
    elapsedSeconds,
    isBusy,
    canRetry,
    sendMessage,
    submitClarification,
    modifyIntentField,
    retryLastRequest,
    cancelActiveRequest,
    startNewConversation,
    switchConversationForTrip,
    markInspectorSample,
  } = useTravelConversation({
    accountScope,
    trips,
    onTripCompleted: handleTripCompleted,
    onTripIncomplete: handleTripIncomplete,
    onNotify: addToast,
  });

  // Load persisted trips after mount (prevents SSR/client hydration mismatch)
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const stored = loadTripsForScope(accountScope);
      tripsHydratedRef.current = true;
      if (stored && stored.length > 0) {
        setTrips(stored);
        setActiveTripId(stored[0].id);
      }

      const savedCurrency = loadCurrencyPreference();
      if (savedCurrency) {
        setCurrency(savedCurrency);
        setCurrencyLocationLabel(
          `Saved preference (${getCurrencyConfig(savedCurrency).name})`,
        );
      }

      const storedWorkspace = loadAccountWorkspace(accountScope);
      accountHydratedRef.current = true;
      if (storedWorkspace) {
        setAccountWorkspace((prev) => ({
          profile: {
            ...prev.profile,
            ...(storedWorkspace.profile ?? {}),
            prefs: {
              ...prev.profile.prefs,
              ...(storedWorkspace.profile?.prefs ?? {}),
            },
          },
          friends: Array.isArray(storedWorkspace.friends)
            ? storedWorkspace.friends
            : prev.friends,
          friendRequests: Array.isArray(storedWorkspace.friendRequests)
            ? storedWorkspace.friendRequests
            : prev.friendRequests,
          loggedOutLocally: Boolean(storedWorkspace.loggedOutLocally),
        }));
        if (storedWorkspace.profile?.theme === "light" || storedWorkspace.profile?.theme === "dark") {
          setTheme(storedWorkspace.profile.theme);
        }
        if (storedWorkspace.profile?.budgetStyle || storedWorkspace.profile?.homeCity) {
          const patch = syncPreferencesToBuilderPatch(
            {
              budgetStyle: storedWorkspace.profile.budgetStyle,
              homeCity: storedWorkspace.profile.homeCity ?? "BOM",
              travelStyle: storedWorkspace.profile.travelStyle ?? "",
            },
            savedCurrency ?? "INR",
          );
          setBuilder((prev) => ({
            ...prev,
            origin: prev.origin || patch.origin || "",
            budget: prev.budget || patch.budget,
            currency: patch.currency,
            travelStyle: prev.travelStyle || patch.travelStyle,
          }));
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, [accountScope]);

  // Persist account workspace for active account scope after initial hydration
  useEffect(() => {
    if (!accountHydratedRef.current) return;
    saveAccountWorkspace(accountScope, accountWorkspace);
  }, [accountScope, accountWorkspace]);

  // Persist trips for active account scope after initial hydration
  useEffect(() => {
    if (!tripsHydratedRef.current) return;
    saveTripsForScope(accountScope, trips);
  }, [accountScope, trips]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Allow Escape key to dismiss active modals or drawers cleanly
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (showCurrencyModal) setShowCurrencyModal(false);
      else if (showAddFriendModal) setShowAddFriendModal(false);
      else if (showLogoutModal) setShowLogoutModal(false);
      else if (supportModalMode) setSupportModalMode(null);
      else if (showFlightDrawer) setShowFlightDrawer(false);
      else if (showStayDrawer) setShowStayDrawer(false);
      else if (showAddStopModal) setShowAddStopModal(false);
      else if (showCreatePollModal) setShowCreatePollModal(false);
      else if (showLogExpenseModal) setShowLogExpenseModal(false);
      else if (reviewModalDest !== null) setReviewModalDest(null);
      else if (showErrorModal) setShowErrorModal(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    showCurrencyModal,
    showAddFriendModal,
    showLogoutModal,
    supportModalMode,
    showFlightDrawer,
    showStayDrawer,
    showAddStopModal,
    showCreatePollModal,
    showLogExpenseModal,
    reviewModalDest,
    showErrorModal,
  ]);

  function copyToClipboard(text: string, toastLabel?: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    } else if (typeof document !== "undefined") {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {
        // ignore clipboard fallback error
      }
      document.body.removeChild(ta);
    }
    if (toastLabel) addToast(`${toastLabel} copied!`);
  }

  function updateActiveTrip(updater: (trip: Trip) => Trip) {
    setTrips((prev) =>
      prev.map((t) => (t.id === activeTrip.id ? updater(t) : t)),
    );
  }

  function handleToggleTheme() {
    const next: ThemeMode = theme === "light" ? "dark" : "light";
    setTheme(next);
    setAccountWorkspace((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        theme: next,
      },
    }));
    addToast(
      next === "dark"
        ? "Midnight Pine dark theme"
        : "Warm Linen light theme",
    );
  }

  function handleSelectTheme(target: ThemeMode) {
    if (theme === target) return;
    setTheme(target);
    setAccountWorkspace((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        theme: target,
      },
    }));
    addToast(
      target === "dark"
        ? "Midnight Pine dark theme"
        : "Warm Linen light theme",
    );
  }

  function handleSyncBuilderPreferences(
    profileExtras: AccountWorkspaceState["profile"],
    nextCurrency: CurrencyCode,
  ) {
    const patch = syncPreferencesToBuilderPatch(profileExtras, nextCurrency);
    setBuilder((prev) => ({
      ...prev,
      origin: patch.origin ?? prev.origin,
      budget: patch.budget,
      currency: patch.currency,
      travelStyle: patch.travelStyle,
    }));
  }

  function handleOpenAuthStudio() {
    setAccountWorkspace((prev) => ({
      ...prev,
      loggedOutLocally: true,
    }));
    switchViewSmooth("account");
  }

  function handleSelectCurrency(next: CurrencyCode) {
    setCurrency(next);
    setCurrencyLocationLabel(
      `Saved preference (${getCurrencyConfig(next).name})`,
    );
    saveCurrencyPreference(next);
    addToast(`Currency set to ${next}`);
  }

  function handleAddFriendSubmit(data: {
    name: string;
    handle: string;
    homeCity: string;
  }) {
    const cleanHandle = data.handle.includes("@")
      ? data.handle
      : `@${data.handle}`;
    setAccountWorkspace((prev) => ({
      ...prev,
      friends: [
        {
          id: `fr-${Date.now()}`,
          name: data.name,
          handle: cleanHandle,
          initials: getInitials(data.name),
          color:
            ACCOUNT_AVATAR_SWATCHES[
              prev.friends.length % ACCOUNT_AVATAR_SWATCHES.length
            ],
          homeCity: data.homeCity,
          sharedTrips: 0,
          status: "pending",
          lastTrip: "",
        },
        ...prev.friends,
      ],
    }));
    setShowAddFriendModal(false);
    addToast(`Invite sent to ${data.name}`);
  }

  function handleAddFriendToActiveTrip(friend: AccountFriend) {
    const first = friend.name.split(" ")[0] ?? friend.name;
    const tripShort = activeTrip.destination.split(",")[0] || "Trip";
    const alreadyInTrip = activeTrip.squad.some(
      (m) =>
        m.name.toLowerCase() === first.toLowerCase() ||
        m.name.toLowerCase() === friend.name.toLowerCase(),
    );
    if (alreadyInTrip) {
      addToast(`${first} is already in ${tripShort}`);
      return;
    }
    const member = createSquadMember(first, activeTrip.squad.length);
    updateActiveTrip((trip) => ({
      ...trip,
      squad: [...trip.squad, member],
    }));
    addToast(`Added ${first} to ${tripShort}`);
  }

  function handleResetChatSession() {
    startNewConversation();
    setBuilder(INITIAL_BUILDER_STATE);
    setChatInput("");
    setLocationNotice("");
    addToast("Started a fresh AI chat session");
  }

  function handleConfirmLogout(clearLocal: boolean) {
    setAccountWorkspace((prev) => ({
      ...prev,
      loggedOutLocally: true,
    }));
    if (clearLocal) {
      startNewConversation();
      setBuilder(INITIAL_BUILDER_STATE);
      setChatInput("");
      clearCurrencyPreference();
      setCurrency("INR");
      setCurrencyLocationLabel("Auto-detected from India (Asia/Kolkata)");
    }
    setShowLogoutModal(false);
    addToast("Logged out of Vihaarii");
  }

  function handleStartNewTrip() {
    startNewConversation();
    setBuilder(INITIAL_BUILDER_STATE);
    setChatInput("");
    setLocationNotice("");
    setShowBuilderOverlay(false);
    setShowErrorModal(false);
    switchViewSmooth("discover");
    setPlannerTab("chat");
    setTimeout(() => {
      chatInputRef.current?.focus();
    }, 180);
    addToast("Started a fresh trip conversation");
  }

  function handleUseCurrentLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setSharedCoords(null);
      setLocationNotice("Enter your departure city to continue planning.");
      return;
    }

    setLocationNotice("Requesting current location...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lon = Number(pos.coords.longitude.toFixed(6));
        setSharedCoords({ latitude: lat, longitude: lon });
        setLocationNotice("");
        addToast("Current location attached for departure lookup");
      },
      () => {
        setSharedCoords(null);
        setLocationNotice("Enter your departure city to continue planning.");
      },
      { timeout: 10_000 },
    );
  }

  function handleClearLocation() {
    setSharedCoords(null);
    setLocationNotice("");
  }

  async function handleSendChatMessage(overridePrompt?: string) {
    const text = (overridePrompt ?? chatInput).trim();
    if (!text || isBusy) return;
    if (!overridePrompt) setChatInput("");

    await sendMessage(text, {
      latitude: sharedCoords?.latitude ?? null,
      longitude: sharedCoords?.longitude ?? null,
      openStudioOnComplete: false,
    });
  }

  async function handleSubmitClarificationForm(values: ClarificationFormValues) {
    await submitClarification(values, {
      latitude: sharedCoords?.latitude ?? null,
      longitude: sharedCoords?.longitude ?? null,
    });
  }

  async function handleModifyIntentField(
    field: string,
    value: string,
    editCurrency?: string | null,
  ) {
    const res = await modifyIntentField(field, value, editCurrency);
    if (res && res.kind === "clarification") {
      switchViewSmooth("discover");
      setPlannerTab("chat");
    }
  }

  async function handleRunBuildTrip() {
    const prompt = buildBuilderPrompt({
      origin: builder.origin,
      destination: builder.destination,
      tripType: builder.tripType,
      departureDate: builder.departureDate,
      returnDate: builder.returnDate,
      adults: builder.adults,
      children: builder.children,
      infants: builder.infants,
      budget: builder.budget,
      currency: builder.currency,
      cabinClass: builder.cabinClass,
      travelStyle: builder.travelStyle,
      nonStop: builder.nonStop,
      note: builder.note,
    });

    setBuilderOverlayPrompt(prompt);
    setShowBuilderOverlay(true);

    const res = await sendMessage(prompt, {
      latitude: sharedCoords?.latitude ?? null,
      longitude: sharedCoords?.longitude ?? null,
      openStudioOnComplete: true,
      skipContextualization: true,
    });

    setShowBuilderOverlay(false);

    if (!res) return;
    if (res.kind === "clarification" || res.kind === "incomplete") {
      setPlannerTab("chat");
      switchViewSmooth("discover");
    } else if (res.kind === "error" && !res.aborted) {
      setShowErrorModal(true);
    }
  }

  function handlePreviewSampleDelhi() {
    setShowErrorModal(false);
    const sample = createSampleDelhiTrip();
    setTrips((prev) => {
      const idx = prev.findIndex((t) => t.id === sample.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = sample;
        return next;
      }
      return [sample, ...prev];
    });
    markInspectorSample(SAMPLE_DELHI_API_RESPONSE);
    setActiveTripId(sample.id);
    setActiveDayIndex(0);
    setSelectedStopId(sample.days[0]?.stops[0]?.id ?? "");
    setStudioTab("itinerary");
    switchViewSmooth("studio");
    addToast("Loaded explicit 7-Day Delhi Sample Demo");
  }

  function handleOpenStarterTrip(destination: string, days: number) {
    const existing = trips.find(
      (t) =>
        t.destination.toLowerCase() === destination.toLowerCase() &&
        t.days.length === days,
    );
    if (existing) {
      switchConversationForTrip(existing);
      setActiveTripId(existing.id);
      setActiveDayIndex(0);
      setSelectedStopId(existing.days[0]?.stops[0]?.id ?? "");
      setStudioTab("itinerary");
      switchViewSmooth("studio");
      return;
    }

    const built = buildTripForDestination({
      id: `trip-demo-${Date.now()}`,
      destination,
      daysCount: days,
      depCityCode: "BOM",
      travelerMode: "Group",
    });
    built.isSample = true;
    setTrips((prev) => [built, ...prev]);
    switchConversationForTrip(built);
    setActiveTripId(built.id);
    setActiveDayIndex(0);
    setSelectedStopId(built.days[0]?.stops[0]?.id ?? "");
    setStudioTab("itinerary");
    switchViewSmooth("studio");
    addToast(`Opened ${destination} (${days}D) demo blueprint`);
  }

  function handleOpenTripById(tripId: string) {
    const target = trips.find((t) => t.id === tripId);
    if (!target) return;
    switchConversationForTrip(target);
    setActiveTripId(target.id);
    setActiveDayIndex(0);
    setSelectedStopId(target.days[0]?.stops[0]?.id ?? "");
    setStudioTab("itinerary");
    switchViewSmooth("studio");
  }

  function handleAddGemToActiveTrip(gem: CommunityGem) {
    const dayIdx = Math.max(0, Math.min(activeDayIndex, activeTrip.days.length - 1));
    const targetDayNum = activeTrip.days[dayIdx]?.day ?? 1;
    const stopId = `gem-${Date.now()}`;
    updateActiveTrip((trip) => {
      const makeGemStop = (existingCount: number) =>
        attachCoordsToStop(
          {
            id: stopId,
            time: "16:30",
            category: gem.category,
            neighborhood: gem.location,
            title: gem.name,
            tip: gem.tip,
            costInr: gem.costInr,
            booked: false,
            x: 30 + ((existingCount * 19) % 52),
            y: 34 + ((existingCount * 17) % 42),
          },
          trip,
        );
      if (trip.days.length === 0) {
        return {
          ...trip,
          days: [
            {
              day: 1,
              title: `${trip.destination} Day 1`,
              stops: [makeGemStop(0)],
            },
          ],
        };
      }
      const nextDays = trip.days.map((d, idx) =>
        idx === dayIdx
          ? { ...d, stops: [...d.stops, makeGemStop(d.stops.length)] }
          : d,
      );
      return { ...trip, days: nextDays };
    });
    addToast(
      `Added "${gem.name}" to ${activeTrip.destination} Day ${targetDayNum}!`,
    );
  }

  function handleSaveCurrentTrip() {
    updateActiveTrip((trip) => ({ ...trip, saved: true }));
    addToast(`Saved "${activeTrip.title}" to My Trips!`);
  }

  function handleAddDay() {
    updateActiveTrip((trip) => {
      const nextNum = trip.days.length + 1;
      const newDay = {
        day: nextNum,
        title: `${trip.destination} Day ${nextNum}`,
        stops: [
          attachCoordsToStop(
            {
              id: `d${nextNum}-s1-${Date.now()}`,
              time: "10:00",
              category: "Sightseeing",
              neighborhood: `${trip.destination} Center`,
              title: `Morning Exploration in ${trip.destination}`,
              tip: "Flexible slow morning to discover local cafés.",
              costInr: null,
              booked: false,
              x: 42,
              y: 48,
            },
            trip,
          ),
        ],
      };
      return { ...trip, days: [...trip.days, newDay] };
    });
    setActiveDayIndex(activeTrip.days.length);
    addToast(`Added Day ${activeTrip.days.length + 1} to your itinerary`);
  }

  function handleQuickRefine(instruction: string) {
    const dayIdx = activeDayIndex;
    const currentDay = activeTrip.days[dayIdx];
    if (!currentDay) return;

    if (instruction.toLowerCase().includes("lighten")) {
      if (currentDay.stops.length > 1) {
        updateActiveTrip((trip) => ({
          ...trip,
          days: trip.days.map((d, idx) =>
            idx === dayIdx ? { ...d, stops: d.stops.slice(0, -1) } : d,
          ),
        }));
        addToast(`Lightened Day ${currentDay.day} schedule`);
      } else {
        addToast(`Day ${currentDay.day} is already light!`);
      }
      return;
    }

    const newStop = createRefinedStop(
      instruction,
      activeTrip.destination,
      currentDay.stops.length + 1,
    );
    updateActiveTrip((trip) => ({
      ...trip,
      days: trip.days.map((d, idx) =>
        idx === dayIdx ? { ...d, stops: [...d.stops, newStop] } : d,
      ),
    }));
    setSelectedStopId(newStop.id);
    if (instruction === "+ Sunset Spot") {
      addToast(`Added "${newStop.title}" to Day ${currentDay.day}`);
    } else {
      addToast(`Vihaarii refined Day ${currentDay.day}`);
    }
  }

  async function handleQuickRefineAi(instruction: string) {
    const dayNum = activeTrip.days[activeDayIndex]?.day ?? 1;
    const prompt = `For Day ${dayNum} of my ${activeTrip.locationLabel} trip: ${instruction}`;

    setBuilderOverlayPrompt(prompt);
    setShowBuilderOverlay(true);

    const res = await sendMessage(prompt, {
      openStudioOnComplete: true,
      skipContextualization: true,
    });

    setShowBuilderOverlay(false);

    if (!res) return;
    if (res.kind === "clarification" || res.kind === "incomplete") {
      setPlannerTab("chat");
      switchViewSmooth("discover");
    } else if (res.kind === "error" && !res.aborted) {
      setShowErrorModal(true);
    }
  }

  function handleToggleRecommendation(recId: string) {
    updateActiveTrip((trip) => ({
      ...trip,
      recommendations: (trip.recommendations ?? []).map((r) =>
        r.id === recId ? { ...r, done: !r.done } : r,
      ),
    }));
  }

  function handleAddCustomStop(data: {
    title: string;
    category: string;
    neighborhood: string;
    time: string;
    costInr: number;
    tip: string;
    lat?: number;
    lng?: number;
    resolvedName?: string;
  }) {
    const dayIdx = activeDayIndex;
    const newStopId = `custom-${Date.now()}`;
    updateActiveTrip((trip) => ({
      ...trip,
      days: trip.days.map((d, idx) =>
        idx === dayIdx
          ? {
              ...d,
              stops: [
                ...d.stops,
                attachCoordsToStop(
                  {
                    id: newStopId,
                    ...data,
                    booked: false,
                    x: 28 + ((d.stops.length * 21) % 54),
                    y: 32 + ((d.stops.length * 19) % 44),
                  },
                  trip,
                ),
              ],
            }
          : d,
      ),
    }));
    setSelectedStopId(newStopId);
    setShowAddStopModal(false);
    addToast(`Added "${data.title}" to Day ${dayIdx + 1}`);
  }

  function handleOptimizeDayRoute(dayIdx: number) {
    const targetDay = activeTrip.days[dayIdx];
    if (!targetDay) return;
    const { stops: reordered, savedKm } = optimizeDayStops(targetDay.stops);
    updateActiveTrip((trip) => ({
      ...trip,
      days: trip.days.map((d, idx) =>
        idx === dayIdx ? { ...d, stops: reordered } : d,
      ),
    }));
    addToast(
      savedKm > 0
        ? `Route optimized — saved ~${savedKm} km`
        : "Route order is already optimal",
    );
  }

  const handleMergeStopCoords = useCallback(
    (tripId: string, coordsByStopId: Record<string, GeoCacheHit>) => {
      setTrips((prev) =>
        prev.map((trip) => {
          if (trip.id !== tripId) return trip;
          let changed = false;
          const nextDays = trip.days.map((day) => ({
            ...day,
            stops: day.stops.map((stop) => {
              const hit = coordsByStopId[stop.id];
              if (!hit) return stop;
              changed = true;
              return {
                ...stop,
                lat: hit.lat,
                lng: hit.lng,
                resolvedName: hit.resolvedName || stop.resolvedName,
              };
            }),
          }));
          return changed ? { ...trip, days: nextDays } : trip;
        }),
      );
    },
    [],
  );

  function handleToggleStopBooked(dayIdx: number, stopId: string) {
    const currentStop = activeTrip.days[dayIdx]?.stops.find(
      (s) => s.id === stopId,
    );
    const nextBooked = !(currentStop?.booked ?? false);
    updateActiveTrip((trip) => ({
      ...trip,
      days: trip.days.map((d, idx) =>
        idx === dayIdx
          ? {
              ...d,
              stops: d.stops.map((s) =>
                s.id === stopId ? { ...s, booked: !s.booked } : s,
              ),
            }
          : d,
      ),
    }));
    addToast(nextBooked ? "Marked as Booked" : "Marked as Pending");
  }

  function handleMoveStop(dayIdx: number, stopId: string, dir: -1 | 1) {
    updateActiveTrip((trip) => ({
      ...trip,
      days: trip.days.map((d, idx) => {
        if (idx !== dayIdx) return d;
        const i = d.stops.findIndex((s) => s.id === stopId);
        const target = i + dir;
        if (i < 0 || target < 0 || target >= d.stops.length) return d;
        const nextStops = [...d.stops];
        const [item] = nextStops.splice(i, 1);
        nextStops.splice(target, 0, item);
        return { ...d, stops: nextStops };
      }),
    }));
  }

  function handleDeleteStop(dayIdx: number, stopId: string) {
    updateActiveTrip((trip) => ({
      ...trip,
      days: trip.days.map((d, idx) =>
        idx === dayIdx
          ? { ...d, stops: d.stops.filter((s) => s.id !== stopId) }
          : d,
      ),
    }));
    addToast("Stop removed from itinerary");
  }

  function handleSelectFlight(flightId: string) {
    const flight = activeTrip.flightOptions.find((f) => f.id === flightId);
    updateActiveTrip((trip) => ({
      ...trip,
      selectedFlightId: flightId,
      consensus: trip.consensus.map((c) =>
        c.kind === "Flight" && flight
          ? {
              ...c,
              title: `${flight.airline} ${flight.flightNumber} (${flight.depCode} → ${flight.arrCode})`,
              subtitle: `${flight.depTime} · ${flight.stopsLabel}`,
            }
          : c,
      ),
    }));
    setShowFlightDrawer(false);
    if (flight) {
      addToast(`Swapped flight to ${flight.airline} ${flight.flightNumber}`);
    }
  }

  function handleSelectStay(stayId: string) {
    const stay = activeTrip.stayOptions.find((s) => s.id === stayId);
    updateActiveTrip((trip) => ({
      ...trip,
      selectedStayId: stayId,
      consensus: trip.consensus.map((c) =>
        c.kind === "Hotel" && stay
          ? {
              ...c,
              title: stay.name,
              subtitle:
                stay.rating !== null
                  ? `${stay.neighborhood} · ★ ${stay.rating}`
                  : stay.neighborhood,
            }
          : c,
      ),
    }));
    setShowStayDrawer(false);
    if (stay) addToast(`Stay updated to ${stay.name}`);
  }

  function handleInviteFriend(name: string) {
    const member = createSquadMember(name, activeTrip.squad.length);
    updateActiveTrip((trip) => ({
      ...trip,
      squad: [...trip.squad, member],
    }));
    addToast(`${member.name} joined the squad & Split Expenses pool!`);
  }

  function handleCopyInviteLink() {
    const slug = activeTrip.destination
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-");
    const url = `https://tripbuddy.app/join/${slug}-2026`;
    copyToClipboard(url, "Invite link");
  }

  function handleVoteConsensus(itemId: string, vote: "up" | "down") {
    updateActiveTrip((trip) => ({
      ...trip,
      consensus: trip.consensus.map((c) => {
        if (c.id !== itemId || c.locked) return c;
        let upvotes = c.upvotes;
        let downvotes = c.downvotes;
        if (c.userVote === vote) {
          if (vote === "up") upvotes = Math.max(0, upvotes - 1);
          else downvotes = Math.max(0, downvotes - 1);
          return { ...c, upvotes, downvotes, userVote: null };
        }
        if (c.userVote === "up") upvotes = Math.max(0, upvotes - 1);
        if (c.userVote === "down") downvotes = Math.max(0, downvotes - 1);
        if (vote === "up") upvotes += 1;
        else downvotes += 1;
        return { ...c, upvotes, downvotes, userVote: vote };
      }),
    }));
  }

  function handleToggleConsensusLock(itemId: string) {
    const currentItem = activeTrip.consensus.find((c) => c.id === itemId);
    const nextLocked = !(currentItem?.locked ?? false);
    updateActiveTrip((trip) => ({
      ...trip,
      consensus: trip.consensus.map((c) =>
        c.id === itemId ? { ...c, locked: !c.locked } : c,
      ),
    }));
    addToast(nextLocked ? "Choice locked" : "Choice unlocked");
  }

  function handleCreatePoll(
    question: string,
    option1: string,
    option2: string,
  ) {
    updateActiveTrip((trip) => ({
      ...trip,
      polls: [
        ...trip.polls,
        {
          id: `poll-${Date.now()}`,
          question,
          votedOptionId: null,
          options: [
            { id: `opt-1-${Date.now()}`, label: option1, votes: 1 },
            { id: `opt-2-${Date.now()}`, label: option2, votes: 0 },
          ],
        },
      ],
    }));
    setShowCreatePollModal(false);
    addToast("Poll created");
  }

  function handleVotePoll(pollId: string, optionId: string) {
    updateActiveTrip((trip) => ({
      ...trip,
      polls: trip.polls.map((p) => {
        if (p.id !== pollId || p.votedOptionId === optionId) return p;
        return {
          ...p,
          votedOptionId: optionId,
          options: p.options.map((o) => {
            if (o.id === optionId) return { ...o, votes: o.votes + 1 };
            if (o.id === p.votedOptionId) {
              return { ...o, votes: Math.max(0, o.votes - 1) };
            }
            return o;
          }),
        };
      }),
    }));
  }

  function handleLogExpense(expense: Omit<ExpenseItem, "id">) {
    updateActiveTrip((trip) => ({
      ...trip,
      expenses: [{ id: `ex-${Date.now()}`, ...expense }, ...trip.expenses],
    }));
    setShowLogExpenseModal(false);
    addToast("Expense logged — settlements updated!");
  }

  function handleDeleteExpense(expenseId: string) {
    updateActiveTrip((trip) => ({
      ...trip,
      expenses: trip.expenses.filter((e) => e.id !== expenseId),
    }));
    addToast("Expense removed");
  }

  function handleToggleSettled(key: string) {
    const isCurrentlySettled = activeTrip.settledKeys.includes(key);
    updateActiveTrip((trip) => ({
      ...trip,
      settledKeys: trip.settledKeys.includes(key)
        ? trip.settledKeys.filter((k) => k !== key)
        : [...trip.settledKeys, key],
    }));
    addToast(
      isCurrentlySettled ? "Settlement reopened" : "Settlement marked paid!",
    );
  }

  function handleCloneTrip(tripId: string) {
    const source = trips.find((t) => t.id === tripId);
    if (!source) return;
    const copy: Trip = {
      ...source,
      id: `trip-copy-${Date.now()}`,
      title: `${source.title} (Copy)`,
      status: "upcoming",
      completedBadge: undefined,
      threadId: null,
      saved: true,
    };
    setTrips((prev) => [copy, ...prev]);
    switchConversationForTrip(copy);
    setActiveTripId(copy.id);
    setActiveDayIndex(0);
    setStudioTab("itinerary");
    switchViewSmooth("studio");
    addToast(`Cloned "${source.title}" into Trip Studio`);
  }

  function handleAddRecommendedPlace(place: RecommendedPlace) {
    const dayIdx = Math.max(0, Math.min(activeDayIndex, activeTrip.days.length - 1));
    const targetDayNum = activeTrip.days[dayIdx]?.day ?? 1;
    updateActiveTrip((trip) => {
      const makeRecStop = (existingCount: number) =>
        attachCoordsToStop(
          {
            id: `place-${Date.now()}`,
            time: "16:00",
            category: place.category,
            neighborhood: place.neighborhood,
            title: place.name,
            tip: place.tip,
            costInr: place.costInr,
            booked: false,
            x: 34 + ((existingCount * 19) % 48),
            y: 36 + ((existingCount * 17) % 42),
          },
          trip,
        );
      if (trip.days.length === 0) {
        return {
          ...trip,
          days: [
            {
              day: 1,
              title: `${trip.destination} Day 1`,
              stops: [makeRecStop(0)],
            },
          ],
        };
      }
      return {
        ...trip,
        days: trip.days.map((d, idx) =>
          idx === dayIdx
            ? { ...d, stops: [...d.stops, makeRecStop(d.stops.length)] }
            : d,
        ),
      };
    });
    addToast(
      `Added "${place.name}" to ${activeTrip.destination} Day ${targetDayNum}!`,
    );
  }

  function handleToggleHelpful(reviewId: string) {
    setReviews((prev) =>
      prev.map((r) => {
        if (r.id !== reviewId) return r;
        const next = !r.userMarkedHelpful;
        return {
          ...r,
          userMarkedHelpful: next,
          helpfulCount: r.helpfulCount + (next ? 1 : -1),
        };
      }),
    );
  }

  function handleCloneCommunityReview(rev: CommunityReview) {
    handleOpenStarterTrip(rev.cloneDestination, rev.cloneDays);
  }

  function handlePublishReview(data: {
    destination: string;
    vibe: "Beaches" | "Culture" | "Mountains";
    rating: number;
    title: string;
    story: string;
    gemName: string;
    gemTip: string;
  }) {
    const newRev: CommunityReview = {
      id: `rev-${Date.now()}`,
      author: "You",
      initials: "YO",
      destination: data.destination,
      dateLabel: "Just now",
      vibe: data.vibe,
      rating: data.rating,
      title: data.title,
      story: data.story,
      recommended: data.gemName
        ? [
            {
              name: data.gemName,
              tip: data.gemTip || "Community traveler pick.",
              category: data.vibe === "Beaches" ? "Beach" : "Sightseeing",
              neighborhood: data.destination.split(",")[0],
              costInr: 600,
            },
          ]
        : [],
      helpfulCount: 1,
      userMarkedHelpful: true,
      cloneDestination: data.destination.split(",")[0],
      cloneDays: 4,
    };
    setReviews((prev) => [newRev, ...prev]);
    setReviewModalDest(null);
    switchViewSmooth("community");
    addToast("Review published to Community!");
  }

  const activeDayNumber = activeTrip.days[activeDayIndex]?.day ?? 1;
  const activeConversationTrip = conversation.activeTripId
    ? trips.find((t) => t.id === conversation.activeTripId)
    : undefined;

  const viewportTransitionClass =
    viewStage === "exiting"
      ? viewDir > 0
        ? "tb-main tb-view-exit-left"
        : "tb-main tb-view-exit-right"
      : viewStage === "entering"
        ? viewDir > 0
          ? "tb-main tb-view-enter-right"
          : "tb-main tb-view-enter-left"
        : "tb-main";

  const isAuthMode =
    activeView === "account" && accountWorkspace.loggedOutLocally;

  return (
    <div className="tb-app">
      <Header
        activeView={navIndicatorView}
        activeTrip={activeTrip}
        currency={currency}
        theme={theme}
        accountProfile={accountProfile}
        authMode={isAuthMode}
        onSwitchView={switchViewSmooth}
        onOpenAuth={handleOpenAuthStudio}
        onOpenCurrencyModal={() => setShowCurrencyModal(true)}
        onToggleTheme={handleToggleTheme}
        onNewTrip={handleStartNewTrip}
        onOpenFeedback={() => setSupportModalMode("feedback")}
        onOpenReportIssue={() => setSupportModalMode("issue")}
      />

      <main
        id="app-viewport"
        className={isAuthMode ? "tb-main p-0" : viewportTransitionClass}
      >
        {activeView === "discover" && (
          <DiscoverView
            plannerTab={plannerTab}
            onSwitchPlannerTab={setPlannerTab}
            conversation={conversation}
            chatInput={chatInput}
            onChatInputChange={setChatInput}
            chatInputRef={chatInputRef}
            isBusy={isBusy}
            elapsedSeconds={elapsedSeconds}
            canRetry={canRetry}
            locationNotice={locationNotice}
            sharedCoords={sharedCoords}
            onUseCurrentLocation={handleUseCurrentLocation}
            onClearLocation={handleClearLocation}
            onSendMessage={handleSendChatMessage}
            onSubmitClarification={handleSubmitClarificationForm}
            onModifyIntentField={handleModifyIntentField}
            onRetry={() => void retryLastRequest()}
            onCancel={cancelActiveRequest}
            onStartNewTrip={handleStartNewTrip}
            builder={builder}
            builderDestRef={builderDestRef}
            onUpdateBuilder={(patch) =>
              setBuilder((prev) => ({ ...prev, ...patch }))
            }
            onRunBuildTrip={() => void handleRunBuildTrip()}
            onPreviewSampleDelhi={handlePreviewSampleDelhi}
            onOpenStarterTrip={handleOpenStarterTrip}
            onOpenTripById={handleOpenTripById}
            onJumpToActiveStudio={() => switchViewSmooth("studio")}
            onAddGemToActiveTrip={handleAddGemToActiveTrip}
            activeDestinationName={activeTrip.destination}
            activeDayNumber={activeDayNumber}
            currency={currency}
            estimatedTotalCost={activeConversationTrip?.apiEstimatedTotal}
            itineraryCurrency={activeConversationTrip?.itineraryCurrency}
            onGoToCommunity={() => switchViewSmooth("community")}
          />
        )}

        {activeView === "studio" && (
          <TripStudioView
            trip={activeTrip}
            studioTab={studioTab}
            onSwitchStudioTab={setStudioTab}
            activeDayIndex={activeDayIndex}
            onSelectDay={(idx) => {
              setActiveDayIndex(idx);
              setSelectedStopId(activeTrip.days[idx]?.stops[0]?.id ?? "");
            }}
            selectedStopId={selectedStopId}
            onSelectStop={setSelectedStopId}
            currency={currency}
            isBusy={isBusy}
            onSaveTrip={handleSaveCurrentTrip}
            onModifyIntentField={(field, val, curr) =>
              void handleModifyIntentField(field, val, curr)
            }
            onAddDay={handleAddDay}
            onOpenAddStopModal={() => setShowAddStopModal(true)}
            onQuickRefine={handleQuickRefine}
            onQuickRefineAi={(inst) => void handleQuickRefineAi(inst)}
            onToggleStopBooked={handleToggleStopBooked}
            onMoveStop={handleMoveStop}
            onDeleteStop={handleDeleteStop}
            onToggleRecommendation={handleToggleRecommendation}
            onOptimizeDay={handleOptimizeDayRoute}
            onMergeStopCoords={handleMergeStopCoords}
            onOpenFlightDrawer={() => setShowFlightDrawer(true)}
            onOpenStayDrawer={() => setShowStayDrawer(true)}
            onSelectStay={handleSelectStay}
            onPhase2Notice={(label) =>
              addToast(`${label} routing is coming in Vihaarii Phase 2!`)
            }
            onCopyMarkdown={(md) => copyToClipboard(md, "Markdown brief")}
            onInviteFriend={handleInviteFriend}
            onCopyInviteLink={handleCopyInviteLink}
            onVoteConsensus={handleVoteConsensus}
            onToggleConsensusLock={handleToggleConsensusLock}
            onOpenCreatePollModal={() => setShowCreatePollModal(true)}
            onVotePoll={handleVotePoll}
            onOpenLogExpenseModal={() => setShowLogExpenseModal(true)}
            onDeleteExpense={handleDeleteExpense}
            onToggleSettled={handleToggleSettled}
          />
        )}

        {activeView === "trips" && (
          <MyTripsView
            trips={trips}
            filter={tripsFilter}
            onFilterChange={setTripsFilter}
            currency={currency}
            onOpenTrip={handleOpenTripById}
            onCloneTrip={handleCloneTrip}
            onWriteReview={(dest) => setReviewModalDest(dest)}
          />
        )}

        {activeView === "community" && (
          <CommunityView
            reviews={reviews}
            filter={communityFilter}
            onFilterChange={setCommunityFilter}
            search={communitySearch}
            onSearchChange={setCommunitySearch}
            onOpenReviewModal={() => setReviewModalDest("")}
            onAddPlaceToTrip={handleAddRecommendedPlace}
            onToggleHelpful={handleToggleHelpful}
            onCloneItinerary={handleCloneCommunityReview}
          />
        )}

        {activeView === "account" && (
          <AccountView
            profile={accountProfile}
            workspace={accountWorkspace}
            trips={trips}
            activeTrip={activeTrip}
            reviews={reviews}
            currency={currency}
            currencyLocationLabel={currencyLocationLabel}
            theme={theme}
            threadId={conversation.threadId}
            onUpdateWorkspace={setAccountWorkspace}
            onOpenCurrencyModal={() => setShowCurrencyModal(true)}
            onOpenAddFriendModal={() => setShowAddFriendModal(true)}
            onOpenLogoutModal={() => setShowLogoutModal(true)}
            onSelectTheme={handleSelectTheme}
            onSelectCurrency={handleSelectCurrency}
            onSwitchToDiscover={() => switchViewSmooth("discover")}
            onSwitchToTrips={() => switchViewSmooth("trips")}
            onSwitchToCommunity={() => switchViewSmooth("community")}
            onSyncBuilderPreferences={handleSyncBuilderPreferences}
            onAddFriendToActiveTrip={handleAddFriendToActiveTrip}
            onResetThread={handleResetChatSession}
            onCopyThreadId={(txt) => copyToClipboard(txt, "Chat ID")}
            onProfileRefresh={onProfileRefresh}
            onToast={addToast}
            onOpenFeedback={() => setSupportModalMode("feedback")}
            onOpenReportIssue={() => setSupportModalMode("issue")}
          />
        )}
      </main>

      {!isAuthMode && (
        <footer className="tb-footer">
        <div className="tb-footer-inner">
          <div className="flex items-center gap-2.5 logo-wrap">
            <span className="tb-footer-emblem-box">
              <TripBuddyLogoSvg className="w-6 h-6 shrink-0" planeMotion="static" />
            </span>
            <span className="font-extrabold text-sm tracking-tight">
              <span className="wordmark-trip">Vihaa</span>
              <span className="wordmark-buddy">rii</span>
            </span>
            <span>·</span>
            <span>Plan together, travel calmer.</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono-num">
            <span>Flight Status Research · Trains/Cabs Phase 2</span>
            <span>·</span>
            <button
              type="button"
              onClick={() => setSupportModalMode("feedback")}
              className="text-accent font-bold bg-transparent border-0 p-0 hover:underline"
            >
              Share Feedback
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => setSupportModalMode("issue")}
              className="text-accent font-bold bg-transparent border-0 p-0 hover:underline"
            >
              Report Issue
            </button>
          </div>
        </div>
      </footer>
      )}

      {/* Modals & Drawers */}
      {showBuilderOverlay && isBusy && (
        <BuildingTripModal
          prompt={builderOverlayPrompt}
          planningStatus={conversation.status}
          elapsedSeconds={elapsedSeconds}
          onCancel={() => {
            cancelActiveRequest();
            setShowBuilderOverlay(false);
          }}
        />
      )}

      {showErrorModal && conversation.error && inspector.lastRequest && (
        <ApiErrorModal
          errorMessage={conversation.error}
          payload={inspector.lastRequest}
          onClose={() => setShowErrorModal(false)}
          onRetry={() => {
            setShowErrorModal(false);
            setShowBuilderOverlay(true);
            void retryLastRequest().finally(() => setShowBuilderOverlay(false));
          }}
          onCopyJson={(txt) => copyToClipboard(txt, "Request JSON")}
        />
      )}

      {showAddStopModal && (
        <AddStopModal
          dayNumber={activeTrip.days[activeDayIndex]?.day ?? 1}
          destination={activeTrip.destination}
          currency={currency}
          onClose={() => setShowAddStopModal(false)}
          onSubmit={handleAddCustomStop}
        />
      )}

      {showCreatePollModal && (
        <CreatePollModal
          onClose={() => setShowCreatePollModal(false)}
          onSubmit={handleCreatePoll}
        />
      )}

      {showLogExpenseModal && (
        <LogExpenseModal
          squad={activeTrip.squad}
          currency={currency}
          onClose={() => setShowLogExpenseModal(false)}
          onSubmit={handleLogExpense}
        />
      )}

      {reviewModalDest !== null && (
        <PublishReviewModal
          initialDestination={reviewModalDest}
          onClose={() => setReviewModalDest(null)}
          onSubmit={handlePublishReview}
        />
      )}

      {showFlightDrawer && (
        <FlightCompareDrawer
          options={activeTrip.flightOptions}
          selectedId={activeTrip.selectedFlightId}
          currency={currency}
          onSelect={handleSelectFlight}
          onClose={() => setShowFlightDrawer(false)}
        />
      )}

      {showStayDrawer && (
        <StayCompareDrawer
          options={activeTrip.stayOptions}
          selectedId={activeTrip.selectedStayId}
          currency={currency}
          onSelect={handleSelectStay}
          onClose={() => setShowStayDrawer(false)}
        />
      )}

      {showCurrencyModal && (
        <CurrencyModal
          currency={currency}
          onSelect={handleSelectCurrency}
          onClose={() => setShowCurrencyModal(false)}
        />
      )}

      {showAddFriendModal && (
        <AddFriendModal
          onClose={() => setShowAddFriendModal(false)}
          onSubmit={handleAddFriendSubmit}
        />
      )}

      {showLogoutModal && (
        <LogoutModal
          userName={
            accountWorkspace.profile.name ||
            accountProfile.name ||
            "Explorer"
          }
          onClose={() => setShowLogoutModal(false)}
          onConfirm={handleConfirmLogout}
        />
      )}

      {supportModalMode && (
        <FeedbackModal
          key={supportModalMode}
          initialMode={supportModalMode}
          initialCategory={getInitialFeedbackCategory(activeView, studioTab)}
          defaultName={defaultUserName}
          defaultEmail={defaultUserEmail}
          flowContext={{
            activeView,
            studioTab: activeView === "studio" ? studioTab : undefined,
            planningStatus: conversation.status,
            destination:
              conversation.travelIntent?.destination ?? activeTrip.destination,
            threadId: conversation.threadId ?? undefined,
          }}
          onClose={() => setSupportModalMode(null)}
          onSuccessToast={(msg) => addToast(msg)}
          onCopyFallbackText={(txt) =>
            copyToClipboard(
              txt,
              supportModalMode === "issue" ? "Issue markdown" : "Feedback email",
            )
          }
        />
      )}

      {!isAuthMode && (
        <MobileBottomNav
          activeView={navIndicatorView}
          onSwitchView={switchViewSmooth}
        />
      )}

      <ToastStack toasts={toasts} />
    </div>
  );
}
