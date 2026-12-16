"use client";

import { useEffect, useRef, useState } from "react";
import type {
  ApiInspectorState,
  ChatMessage,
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
  TravelApiRequest,
  TravelApiResponse,
  Trip,
  TripsFilter,
  ViewMode,
} from "./types";
import {
  CITY_MAP,
  INITIAL_COMMUNITY_REVIEWS,
  SAMPLE_DELHI_API_RESPONSE,
  TRAVEL_API_ENDPOINT,
  buildTripForDestination,
  computeTripTotals,
  createInitialTrips,
  createRefinedStop,
  createSquadMember,
  generateThreadId,
  getCoordinatesForCity,
  getOrCreateThreadId,
  hydrateTripFromApiResponse,
  parseTripPrompt,
} from "./data";
import { TripBuddyLogoSvg } from "./Artwork";
import { Header } from "./Header";
import { DiscoverView } from "./DiscoverView";
import { TripStudioView } from "./TripStudioView";
import { MyTripsView } from "./MyTripsView";
import { CommunityView } from "./CommunityView";
import {
  AddStopModal,
  ApiErrorModal,
  ApiInspectorDrawer,
  BuildingTripModal,
  CreatePollModal,
  FlightCompareDrawer,
  LogExpenseModal,
  PublishReviewModal,
  StayCompareDrawer,
  ToastStack,
} from "./Modals";

interface CallApiOptions {
  showOverlay: boolean;
  openStudioOnSuccess: boolean;
  destinationOverride?: string;
  depCityOverride?: string;
  modeOverride?: Trip["travelerMode"];
  vibesOverride?: string[];
}

export function TripBuddyStudio() {
  const [trips, setTrips] = useState<Trip[]>(() => createInitialTrips());
  const [activeTripId, setActiveTripId] = useState<string>("trip-goa-up");
  const [activeView, setActiveView] = useState<ViewMode>("discover");
  const [studioTab, setStudioTab] = useState<StudioTab>("itinerary");
  const [plannerTab, setPlannerTab] = useState<PlannerTab>("chat");
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [selectedStopId, setSelectedStopId] = useState("");
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [currency, setCurrency] = useState<CurrencyCode>("INR");

  // Discover Builder state
  const [builderDest, setBuilderDest] = useState("Delhi");
  const [builderDepCity, setBuilderDepCity] = useState("JFK");
  const [customLat, setCustomLat] = useState<number | null>(null);
  const [customLon, setCustomLon] = useState<number | null>(null);
  const [builderDuration, setBuilderDuration] = useState(7);
  const [builderMode, setBuilderMode] = useState<Trip["travelerMode"]>("Couple");
  const [builderBudget, setBuilderBudget] = useState("20000");
  const [builderVibes, setBuilderVibes] = useState<string[]>([
    "Culture & Heritage",
    "Local Food",
  ]);
  const [showNote, setShowNote] = useState(false);
  const [builderNote, setBuilderNote] = useState("");

  // Chat state
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);

  // Live API & Inspector state
  const [apiState, setApiState] = useState<ApiInspectorState>(() => ({
    threadId: getOrCreateThreadId(),
    status: "ready",
    lastLatencyMs: null,
    lastLlmCalls: null,
    lastSource: null,
    lastRequest: null,
    lastResponse: null,
  }));
  const [showApiInspector, setShowApiInspector] = useState(false);
  const [apiErrorState, setApiErrorState] = useState<{
    errorMessage: string;
    payload: TravelApiRequest;
    retryOptions: CallApiOptions;
  } | null>(null);

  // Filters
  const [tripsFilter, setTripsFilter] = useState<TripsFilter>("all");
  const [communityFilter, setCommunityFilter] = useState<CommunityFilter>("All");
  const [communitySearch, setCommunitySearch] = useState("");
  const [reviews, setReviews] = useState<CommunityReview[]>(
    INITIAL_COMMUNITY_REVIEWS,
  );

  // Overlays & Modals
  const [buildingOverlay, setBuildingOverlay] = useState<{
    prompt: string;
    elapsedSeconds: number;
  } | null>(null);
  const [showAddStopModal, setShowAddStopModal] = useState(false);
  const [showCreatePollModal, setShowCreatePollModal] = useState(false);
  const [showLogExpenseModal, setShowLogExpenseModal] = useState(false);
  const [reviewModalDest, setReviewModalDest] = useState<string | null>(null);
  const [showFlightDrawer, setShowFlightDrawer] = useState(false);
  const [showStayDrawer, setShowStayDrawer] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const builderDestRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const activeTrip = trips.find((t) => t.id === activeTripId) ?? trips[0];

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  function addToast(message: string) {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }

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
    addToast(
      next === "dark"
        ? "Midnight Pine dark theme"
        : "Warm Linen light theme",
    );
  }

  function handleToggleCurrency() {
    const next: CurrencyCode = currency === "INR" ? "USD" : "INR";
    setCurrency(next);
    addToast(`Currency switched to ${next}`);
  }

  function handleNewTrip() {
    setActiveView("discover");
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => {
      if (plannerTab === "chat") {
        chatInputRef.current?.focus();
      } else {
        builderDestRef.current?.focus();
      }
    }, 120);
  }

  function handleUseBrowserLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      addToast("Geolocation is not supported by your browser");
      return;
    }
    addToast("Requesting GPS coordinates...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        setCustomLat(lat);
        setCustomLon(lon);
        addToast(`GPS locked: ${lat}, ${lon}`);
      },
      () =>
        addToast(
          "Location permission denied — using departure city coordinates",
        ),
    );
  }

  function handleResetThread() {
    const nextId = generateThreadId();
    try {
      window.localStorage.setItem("tripbuddy_thread_id", nextId);
    } catch {
      // ignore storage failure
    }
    setApiState((prev) => ({ ...prev, threadId: nextId }));
    setChatMessages([]);
    addToast("Started a fresh conversation thread");
  }

  function handleCancelLiveApi() {
    if (abortControllerRef.current) {
      try {
        abortControllerRef.current.abort();
      } catch {
        // ignore abort error
      }
    }
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    setBuildingOverlay(null);
    setChatLoading(false);
    setApiState((prev) => ({ ...prev, status: "ready" }));
    addToast("API request cancelled");
  }

  async function callTravelApi(
    message: string,
    options: CallApiOptions,
  ): Promise<{ ok: boolean; trip?: Trip; data?: TravelApiResponse }> {
    const { latitude, longitude } = getCoordinatesForCity(
      options.depCityOverride ?? builderDepCity,
      customLat,
      customLon,
    );
    const payload: TravelApiRequest = {
      message,
      latitude,
      longitude,
      thread_id: apiState.threadId,
    };

    setApiState((prev) => ({
      ...prev,
      status: "loading",
      lastRequest: payload,
    }));

    if (abortControllerRef.current) {
      try {
        abortControllerRef.current.abort();
      } catch {
        // ignore
      }
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), 65_000);

    const startTs = performance.now();
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    if (options.showOverlay) {
      setBuildingOverlay({ prompt: message, elapsedSeconds: 0 });
      timerIntervalRef.current = setInterval(() => {
        const sec = (performance.now() - startTs) / 1000;
        setBuildingOverlay((curr) =>
          curr ? { ...curr, elapsedSeconds: sec } : null,
        );
      }, 150);
    }

    try {
      const res = await fetch(TRAVEL_API_ENDPOINT, {
        method: "POST",
        headers: { Accept: "*/*", "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }

      const data = (await res.json().catch(() => null)) as TravelApiResponse | null;
      if (!res.ok || !data || data.success === false) {
        throw new Error(
          data?.error ||
            data?.message ||
            `HTTP ${res.status} ${res.statusText}`,
        );
      }

      const latency = Math.round(performance.now() - startTs);
      const nextThread = data.thread_id || apiState.threadId;
      try {
        window.localStorage.setItem("tripbuddy_thread_id", nextThread);
      } catch {
        // ignore
      }

      setApiState((prev) => ({
        ...prev,
        status: "live",
        threadId: nextThread,
        lastLatencyMs: latency,
        lastLlmCalls: data.llm_calls ?? null,
        lastSource: "Live Backend",
        lastResponse: data,
      }));

      setBuildingOverlay(null);

      const hydrated = hydrateTripFromApiResponse(
        data,
        {
          message,
          destination: options.destinationOverride ?? builderDest,
          depCity: options.depCityOverride ?? builderDepCity,
          mode: options.modeOverride ?? builderMode,
          vibes: options.vibesOverride ?? builderVibes,
        },
        "Live Backend",
      );

      setTrips((prev) => [hydrated, ...prev]);
      setActiveTripId(hydrated.id);
      setActiveDayIndex(0);
      setSelectedStopId(hydrated.days[0]?.stops[0]?.id ?? "");

      if (options.openStudioOnSuccess) {
        setStudioTab("itinerary");
        setActiveView("studio");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      addToast(`Live TripBuddy AI plan ready (${latency}ms)!`);
      return { ok: true, trip: hydrated, data };
    } catch (err) {
      clearTimeout(timeoutId);
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      setBuildingOverlay(null);
      setApiState((prev) => ({ ...prev, status: "error" }));

      if (err instanceof Error && err.name === "AbortError") {
        addToast("API request cancelled or timed out");
        return { ok: false };
      }

      const errorMessage =
        err instanceof Error ? err.message : "Network or backend error";
      setApiErrorState({
        errorMessage,
        payload,
        retryOptions: options,
      });
      return { ok: false };
    }
  }

  function handleLoadSampleDelhiResponse() {
    setApiErrorState(null);
    setShowApiInspector(false);
    const data = SAMPLE_DELHI_API_RESPONSE;
    const reqPayload: TravelApiRequest = apiState.lastRequest ?? {
      message:
        "Plan a trip to Delhi for 7 days for 2 people under the budget of 20000",
      latitude: 40.7128,
      longitude: -74.006,
      thread_id: data.thread_id,
    };

    setApiState((prev) => ({
      ...prev,
      status: "sample",
      lastLatencyMs: 1420,
      lastLlmCalls: data.llm_calls ?? 2,
      lastSource: "Sample Payload",
      lastRequest: reqPayload,
      lastResponse: data,
    }));

    const hydrated = hydrateTripFromApiResponse(
      data,
      {
        message: reqPayload.message,
        destination: "Delhi, India",
        depCity: "JFK",
        mode: "Couple",
        vibes: ["Culture & Heritage", "Local Food"],
      },
      "Sample Payload",
    );

    setTrips((prev) => [hydrated, ...prev]);
    setActiveTripId(hydrated.id);
    setActiveDayIndex(0);
    setSelectedStopId(hydrated.days[0]?.stops[0]?.id ?? "");
    setStudioTab("itinerary");
    setActiveView("studio");
    window.scrollTo({ top: 0, behavior: "smooth" });
    addToast("Loaded 7-Day Delhi Sample API Response into Trip Studio!");
  }

  function handleRunBuildTrip() {
    const dest = builderDest.trim() || "Delhi";
    const depLabel =
      CITY_MAP.find((c) => c.code === builderDepCity)?.label ?? builderDepCity;
    const travelerCount =
      builderMode === "Solo" ? 1 : builderMode === "Couple" ? 2 : 4;
    const budgetPart = builderBudget
      ? ` under the budget of ${builderBudget}`
      : "";
    const vibesPart = builderVibes.length
      ? ` focusing on ${builderVibes.join(", ")}`
      : "";
    const notePart = builderNote.trim()
      ? `. Additional preferences: ${builderNote.trim()}`
      : "";
    const message = `Plan a trip to ${dest} from ${depLabel} for ${builderDuration} days for ${travelerCount} people (${builderMode})${budgetPart}${vibesPart}${notePart}`;

    void callTravelApi(message, {
      showOverlay: true,
      openStudioOnSuccess: true,
      destinationOverride: dest,
      depCityOverride: builderDepCity,
      modeOverride: builderMode,
      vibesOverride: builderVibes,
    });
  }

  async function handleSendChat(overridePrompt?: string) {
    const raw = (overridePrompt ?? chatInput).trim();
    if (!raw || chatLoading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: raw,
    };

    const parsed = parseTripPrompt(raw, {
      destination: builderDest,
      depCity: builderDepCity,
      duration: builderDuration,
      mode: builderMode,
      budget: builderBudget,
      vibes: builderVibes,
    });

    setBuilderDest(parsed.destination);
    setBuilderDepCity(parsed.depCity);
    setBuilderDuration(parsed.duration);
    setBuilderMode(parsed.mode);
    setBuilderBudget(parsed.budget);
    setBuilderVibes(parsed.vibes);

    setChatMessages((prev) => [...prev, userMsg]);
    if (!overridePrompt) setChatInput("");
    setChatLoading(true);

    const res = await callTravelApi(raw, {
      showOverlay: false,
      openStudioOnSuccess: false,
      destinationOverride: parsed.destination,
      depCityOverride: parsed.depCity,
      modeOverride: parsed.mode,
      vibesOverride: parsed.vibes,
    });

    setChatLoading(false);

    if (res.ok && res.trip) {
      const t = res.trip;
      const bd = computeTripTotals(t);
      const depLabel =
        CITY_MAP.find((c) => c.code === t.depCityCode)?.label ?? t.depCityCode;
      const aiMsg: ChatMessage = {
        id: `a-${Date.now() + 1}`,
        role: "assistant" as never,
        text: `Planned a ${t.days.length}-day trip to ${t.locationLabel} via TripBuddy Multi-Agent API (${res.data?.llm_calls ?? 1} LLM calls).`,
        draft: {
          tripId: t.id,
          destination: t.locationLabel,
          depLabel,
          duration: t.days.length,
          mode: t.travelerMode,
          vibes: parsed.vibes,
          estInr: t.apiEstimatedTotal ?? bd.grandTotalInr,
          recs: (t.recommendations ?? []).slice(0, 2).map((r) => r.text),
        },
      };
      setChatMessages((prev) => [...prev, { ...aiMsg, role: "ai" }]);
    }

    setTimeout(() => {
      const thread = document.getElementById("tb-chat-thread");
      if (thread) thread.scrollTop = thread.scrollHeight;
    }, 40);
  }

  function handleOpenStarterTrip(destination: string, days: number) {
    const existing = trips.find(
      (t) =>
        t.destination.toLowerCase() === destination.toLowerCase() &&
        t.days.length === days,
    );
    if (existing) {
      setActiveTripId(existing.id);
      setActiveDayIndex(0);
      setSelectedStopId(existing.days[0]?.stops[0]?.id ?? "");
      setStudioTab("itinerary");
      setActiveView("studio");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const built = buildTripForDestination({
      id: `trip-${Date.now()}`,
      destination,
      daysCount: days,
      depCityCode: builderDepCity,
      travelerMode: builderMode,
      vibes: builderVibes,
    });
    setTrips((prev) => [built, ...prev]);
    setActiveTripId(built.id);
    setActiveDayIndex(0);
    setSelectedStopId(built.days[0]?.stops[0]?.id ?? "");
    setStudioTab("itinerary");
    setActiveView("studio");
    window.scrollTo({ top: 0, behavior: "smooth" });
    addToast(`Opened ${destination} (${days}D) in Trip Studio`);
  }

  function handleAddGemToActiveTrip(gem: CommunityGem) {
    const dayIdx = Math.min(activeDayIndex, activeTrip.days.length - 1);
    const targetDayNum = activeTrip.days[dayIdx]?.day ?? 1;
    const stopId = `gem-${Date.now()}`;
    updateActiveTrip((trip) => {
      const nextDays = trip.days.map((d, idx) =>
        idx === dayIdx
          ? {
              ...d,
              stops: [
                ...d.stops,
                {
                  id: stopId,
                  time: "16:30",
                  category: gem.category,
                  neighborhood: gem.location,
                  title: gem.name,
                  tip: gem.tip,
                  costInr: gem.costInr,
                  booked: false,
                  x: 30 + ((d.stops.length * 19) % 52),
                  y: 34 + ((d.stops.length * 17) % 42),
                },
              ],
            }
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
          {
            id: `d${nextNum}-s1-${Date.now()}`,
            time: "10:00",
            category: "Sightseeing",
            neighborhood: `${trip.destination} Center`,
            title: `Morning Exploration in ${trip.destination}`,
            tip: "Flexible slow morning to discover local cafés.",
            costInr: 900,
            booked: false,
            x: 42,
            y: 48,
          },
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
      addToast(`TripBuddy refined Day ${currentDay.day}`);
    }
  }

  function handleQuickRefineAi(instruction: string) {
    const dayNum = activeTrip.days[activeDayIndex]?.day ?? 1;
    const prompt = `For Day ${dayNum} of my ${activeTrip.locationLabel} trip: ${instruction}`;
    void callTravelApi(prompt, {
      showOverlay: true,
      openStudioOnSuccess: true,
      destinationOverride: activeTrip.destination,
      depCityOverride: activeTrip.depCityCode,
      modeOverride: activeTrip.travelerMode,
      vibesOverride: activeTrip.vibes,
    });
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
                {
                  id: newStopId,
                  ...data,
                  booked: false,
                  x: 28 + ((d.stops.length * 21) % 54),
                  y: 32 + ((d.stops.length * 19) % 44),
                },
              ],
            }
          : d,
      ),
    }));
    setSelectedStopId(newStopId);
    setShowAddStopModal(false);
    addToast(`Added "${data.title}" to Day ${dayIdx + 1}`);
  }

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
              subtitle: `${stay.neighborhood} · ★ ${stay.rating}`,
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

  function handleOpenTripById(tripId: string) {
    const target = trips.find((t) => t.id === tripId);
    if (!target) return;
    setActiveTripId(tripId);
    setActiveDayIndex(0);
    setSelectedStopId(target.days[0]?.stops[0]?.id ?? "");
    setStudioTab("itinerary");
    setActiveView("studio");
    window.scrollTo({ top: 0, behavior: "smooth" });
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
      saved: true,
    };
    setTrips((prev) => [copy, ...prev]);
    setActiveTripId(copy.id);
    setActiveDayIndex(0);
    setStudioTab("itinerary");
    setActiveView("studio");
    window.scrollTo({ top: 0, behavior: "smooth" });
    addToast(`Cloned "${source.title}" into Trip Studio`);
  }

  function handleAddRecommendedPlace(place: RecommendedPlace) {
    const dayIdx = Math.min(activeDayIndex, activeTrip.days.length - 1);
    const targetDayNum = activeTrip.days[dayIdx]?.day ?? 1;
    updateActiveTrip((trip) => ({
      ...trip,
      days: trip.days.map((d, idx) =>
        idx === dayIdx
          ? {
              ...d,
              stops: [
                ...d.stops,
                {
                  id: `place-${Date.now()}`,
                  time: "16:00",
                  category: place.category,
                  neighborhood: place.neighborhood,
                  title: place.name,
                  tip: place.tip,
                  costInr: place.costInr,
                  booked: false,
                  x: 34 + ((d.stops.length * 19) % 48),
                  y: 36 + ((d.stops.length * 17) % 42),
                },
              ],
            }
          : d,
      ),
    }));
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
    setActiveView("community");
    addToast("Review published to Community!");
  }

  const activeDayNumber = activeTrip.days[activeDayIndex]?.day ?? 1;

  return (
    <div className="tb-app">
      <Header
        activeView={activeView}
        activeTrip={activeTrip}
        currency={currency}
        theme={theme}
        apiStatus={apiState.status}
        onSwitchView={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onToggleCurrency={handleToggleCurrency}
        onToggleTheme={handleToggleTheme}
        onNewTrip={handleNewTrip}
        onOpenApiInspector={() => setShowApiInspector(true)}
      />

      <main id="app-viewport" className="tb-main">
        {activeView === "discover" && (
          <DiscoverView
            plannerTab={plannerTab}
            onSwitchPlannerTab={setPlannerTab}
            chatMessages={chatMessages}
            chatInput={chatInput}
            chatLoading={chatLoading}
            onChatInputChange={setChatInput}
            onSendChat={handleSendChat}
            onClearChat={handleResetThread}
            chatInputRef={chatInputRef}
            builderDest={builderDest}
            onBuilderDestChange={setBuilderDest}
            builderDestRef={builderDestRef}
            builderDepCity={builderDepCity}
            onBuilderDepCityChange={(code) => {
              setBuilderDepCity(code);
              setCustomLat(null);
              setCustomLon(null);
            }}
            customLat={customLat}
            customLon={customLon}
            onUseBrowserLocation={handleUseBrowserLocation}
            builderDuration={builderDuration}
            onBuilderDurationChange={setBuilderDuration}
            builderMode={builderMode}
            onBuilderModeChange={setBuilderMode}
            builderBudget={builderBudget}
            onBuilderBudgetChange={setBuilderBudget}
            builderVibes={builderVibes}
            onToggleBuilderVibe={(vibe) =>
              setBuilderVibes((curr) =>
                curr.includes(vibe)
                  ? curr.filter((v) => v !== vibe)
                  : [...curr, vibe],
              )
            }
            showNote={showNote}
            onShowNote={() => setShowNote(true)}
            builderNote={builderNote}
            onBuilderNoteChange={setBuilderNote}
            onRunBuildTrip={handleRunBuildTrip}
            onPreviewSampleDelhi={handleLoadSampleDelhiResponse}
            onOpenStarterTrip={handleOpenStarterTrip}
            onOpenTripById={handleOpenTripById}
            onJumpToActiveStudio={() => {
              setActiveView("studio");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onAddGemToActiveTrip={handleAddGemToActiveTrip}
            activeDestinationName={activeTrip.destination}
            activeDayNumber={activeDayNumber}
            currency={currency}
            onGoToCommunity={() => {
              setActiveView("community");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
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
            onSaveTrip={handleSaveCurrentTrip}
            onOpenApiInspector={() => setShowApiInspector(true)}
            onAddDay={handleAddDay}
            onOpenAddStopModal={() => setShowAddStopModal(true)}
            onQuickRefine={handleQuickRefine}
            onQuickRefineAi={handleQuickRefineAi}
            onToggleStopBooked={handleToggleStopBooked}
            onMoveStop={handleMoveStop}
            onDeleteStop={handleDeleteStop}
            onToggleRecommendation={handleToggleRecommendation}
            onOpenFlightDrawer={() => setShowFlightDrawer(true)}
            onOpenStayDrawer={() => setShowStayDrawer(true)}
            onSelectStay={handleSelectStay}
            onPhase2Notice={(label) =>
              addToast(`${label} routing is coming in TripBuddy Phase 2!`)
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
      </main>

      <footer className="tb-footer">
        <div className="tb-footer-inner">
          <div className="flex items-center gap-2.5">
            <TripBuddyLogoSvg className="w-6 h-6 shrink-0" />
            <span className="font-extrabold text-sm tracking-tight">
              <span className="wordmark-trip">Trip</span>
              <span className="wordmark-buddy">Buddy</span>
            </span>
            <span>·</span>
            <span>Plan together, travel calmer.</span>
          </div>
          <div className="flex items-center gap-3 font-mono-num">
            <span>Flights Active · Trains/Cabs Phase 2</span>
            <span>·</span>
            <button
              type="button"
              onClick={() => setShowApiInspector(true)}
              className="text-accent font-bold bg-transparent border-0 p-0 hover:underline"
            >
              API Inspector
            </button>
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      {buildingOverlay && (
        <BuildingTripModal
          prompt={buildingOverlay.prompt}
          elapsedSeconds={buildingOverlay.elapsedSeconds}
          onCancel={handleCancelLiveApi}
        />
      )}

      {apiErrorState && (
        <ApiErrorModal
          errorMessage={apiErrorState.errorMessage}
          payload={apiErrorState.payload}
          onClose={() => setApiErrorState(null)}
          onRetry={() => {
            const { payload, retryOptions } = apiErrorState;
            setApiErrorState(null);
            void callTravelApi(payload.message, retryOptions);
          }}
          onLoadSample={handleLoadSampleDelhiResponse}
          onCopyJson={(txt) => copyToClipboard(txt, "Request JSON")}
        />
      )}

      {showApiInspector && (
        <ApiInspectorDrawer
          api={apiState}
          onClose={() => setShowApiInspector(false)}
          onResetThread={handleResetThread}
          onCopyJson={(txt, label) => copyToClipboard(txt, label)}
          onLoadSample={handleLoadSampleDelhiResponse}
        />
      )}

      {showAddStopModal && (
        <AddStopModal
          dayNumber={activeTrip.days[activeDayIndex]?.day ?? 1}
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

      <ToastStack toasts={toasts} />
    </div>
  );
}
