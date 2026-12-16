"use client";

import { useEffect, useRef, useState } from "react";
import type {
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
  Trip,
  TripsFilter,
  ViewMode,
} from "./types";
import {
  INITIAL_COMMUNITY_REVIEWS,
  buildTripForDestination,
  createInitialTrips,
  createRefinedStop,
  createSquadMember,
  parseChatTripRequest,
} from "./data";
import { TripBuddyLogoSvg } from "./Artwork";
import { Header } from "./Header";
import { DiscoverView } from "./DiscoverView";
import { TripStudioView } from "./TripStudioView";
import { MyTripsView } from "./MyTripsView";
import { CommunityView } from "./CommunityView";
import {
  AddStopModal,
  BuildingTripModal,
  CreatePollModal,
  FlightCompareDrawer,
  LogExpenseModal,
  PublishReviewModal,
  StayCompareDrawer,
  ToastStack,
} from "./Modals";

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
  const [builderDest, setBuilderDest] = useState("Goa");
  const [builderDepCity, setBuilderDepCity] = useState("BOM");
  const [builderDuration, setBuilderDuration] = useState(4);
  const [builderMode, setBuilderMode] = useState<Trip["travelerMode"]>("Group");
  const [builderVibes, setBuilderVibes] = useState<string[]>([
    "Beaches & Sunsets",
    "Local Food",
  ]);
  const [showNote, setShowNote] = useState(false);
  const [builderNote, setBuilderNote] = useState("");

  // Chat state
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "ai-welcome",
      role: "ai",
      text: "Hi! I’m TripBuddy AI. Tell me where you’d like to go, for how many days, and who’s coming—I’ll draft your flights, boutique stay, and daily route. You can also refine it across messages!",
    },
  ]);

  // Filters
  const [tripsFilter, setTripsFilter] = useState<TripsFilter>("all");
  const [communityFilter, setCommunityFilter] = useState<CommunityFilter>("All");
  const [communitySearch, setCommunitySearch] = useState("");
  const [reviews, setReviews] = useState<CommunityReview[]>(
    INITIAL_COMMUNITY_REVIEWS,
  );

  // Overlays & Modals
  const [buildingOverlay, setBuildingOverlay] = useState<{
    destination: string;
    days: number;
    stepIndex: number;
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

  const activeTrip = trips.find((t) => t.id === activeTripId) ?? trips[0];

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  function addToast(message: string) {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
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
        ? "Theme: Midnight Pine"
        : "Theme: Warm Linen & Pine",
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

  function handleRunBuildTrip(override?: {
    destination?: string;
    days?: number;
    depCity?: string;
    mode?: Trip["travelerMode"];
  }) {
    const destination = (override?.destination ?? builderDest).trim() || "Goa";
    const daysCount = override?.days ?? builderDuration;
    const depCityCode = override?.depCity ?? builderDepCity;
    const travelerMode = override?.mode ?? builderMode;

    setBuildingOverlay({ destination, days: daysCount, stepIndex: 0 });
    setTimeout(() => {
      setBuildingOverlay((curr) => (curr ? { ...curr, stepIndex: 1 } : null));
    }, 420);
    setTimeout(() => {
      setBuildingOverlay((curr) => (curr ? { ...curr, stepIndex: 2 } : null));
    }, 840);
    setTimeout(() => {
      const built = buildTripForDestination({
        id: `trip-${Date.now()}`,
        destination,
        daysCount,
        depCityCode,
        travelerMode,
        vibes: builderVibes,
      });
      setTrips((prev) => [built, ...prev]);
      setActiveTripId(built.id);
      setActiveDayIndex(0);
      setSelectedStopId(built.days[0]?.stops[0]?.id ?? "");
      setStudioTab("itinerary");
      setActiveView("studio");
      setBuildingOverlay(null);
      addToast(`${built.destination} · ${built.days.length}D ready in Trip Studio!`);
    }, 1260);
  }

  function handleSendChat(overridePrompt?: string) {
    const text = (overridePrompt ?? chatInput).trim();
    if (!text) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
    };
    const parsed = parseChatTripRequest(text);

    // Sync Visual Trip Builder state with chat prompt
    setBuilderDest(parsed.destination);
    setBuilderDuration(parsed.days);
    setBuilderDepCity(parsed.depCity);
    setBuilderMode(parsed.mode);

    const aiMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: "ai",
      text: `Got it! I drafted a ${parsed.days}-day ${parsed.destination} ${parsed.mode.toLowerCase()} itinerary departing from ${parsed.depCity}, complete with flights, a curated stay, interactive route map, and group split ledger.`,
      suggestedTrip: parsed,
    };

    setChatMessages((prev) => [...prev, userMsg, aiMsg]);
    if (!overridePrompt) setChatInput("");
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
    handleRunBuildTrip({ destination, days });
  }

  function handleAddGemToActiveTrip(gem: CommunityGem) {
    const stopId = `gem-${Date.now()}`;
    updateActiveTrip((trip) => {
      const nextDays = trip.days.map((d, idx) =>
        idx === 0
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
    addToast(`Added "${gem.name}" to Day 1 of ${activeTrip.title}!`);
  }

  function handleSaveCurrentTrip() {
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
      addToast(`Trip Buddy refined Day ${currentDay.day}`);
    }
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
    const currentStop = activeTrip.days[dayIdx]?.stops.find((s) => s.id === stopId);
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
    if (flight) addToast(`Swapped flight to ${flight.airline} ${flight.flightNumber}`);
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
    if (stay) addToast(`Swapped stay to ${stay.name}`);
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
    const slug = activeTrip.destination.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const url = `https://tripbuddy.app/join/${slug}-2026`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    addToast(`Copied invite link: ${url}`);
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

  function handleCreatePoll(question: string, option1: string, option2: string) {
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
            if (o.id === p.votedOptionId) return { ...o, votes: Math.max(0, o.votes - 1) };
            return o;
          }),
        };
      }),
    }));
  }

  function handleLogExpense(expense: Omit<ExpenseItem, "id">) {
    updateActiveTrip((trip) => ({
      ...trip,
      expenses: [
        { id: `ex-${Date.now()}`, ...expense },
        ...trip.expenses,
      ],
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
    addToast(isCurrentlySettled ? "Settlement reopened" : "Settlement marked paid!");
  }

  function handleOpenTripFromMyTrips(tripId: string) {
    setActiveTripId(tripId);
    setActiveDayIndex(0);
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
    updateActiveTrip((trip) => ({
      ...trip,
      days: trip.days.map((d, idx) =>
        idx === 0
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
    addToast(`Added "${place.name}" to Day 1 of ${activeTrip.title}!`);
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
    handleRunBuildTrip({
      destination: rev.cloneDestination,
      days: rev.cloneDays,
    });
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
      dateLabel: "Dec 2026",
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

  return (
    <div className="tb-app">
      <Header
        activeView={activeView}
        activeTrip={activeTrip}
        currency={currency}
        theme={theme}
        onSwitchView={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onToggleCurrency={handleToggleCurrency}
        onToggleTheme={handleToggleTheme}
        onNewTrip={handleNewTrip}
      />

      <main id="app-viewport" className="tb-main">
        {activeView === "discover" && (
          <DiscoverView
            plannerTab={plannerTab}
            onSwitchPlannerTab={setPlannerTab}
            chatMessages={chatMessages}
            chatInput={chatInput}
            onChatInputChange={setChatInput}
            onSendChat={handleSendChat}
            chatInputRef={chatInputRef}
            builderDest={builderDest}
            onBuilderDestChange={setBuilderDest}
            builderDestRef={builderDestRef}
            builderDepCity={builderDepCity}
            onBuilderDepCityChange={setBuilderDepCity}
            builderDuration={builderDuration}
            onBuilderDurationChange={setBuilderDuration}
            builderMode={builderMode}
            onBuilderModeChange={setBuilderMode}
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
            onOpenStarterTrip={handleOpenStarterTrip}
            onAddGemToActiveTrip={handleAddGemToActiveTrip}
            activeDestinationName={activeTrip.destination}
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
            onAddDay={handleAddDay}
            onOpenAddStopModal={() => setShowAddStopModal(true)}
            onQuickRefine={handleQuickRefine}
            onToggleStopBooked={handleToggleStopBooked}
            onMoveStop={handleMoveStop}
            onDeleteStop={handleDeleteStop}
            onOpenFlightDrawer={() => setShowFlightDrawer(true)}
            onOpenStayDrawer={() => setShowStayDrawer(true)}
            onPhase2Notice={(label) =>
              addToast(`${label} routing is coming in Trip Buddy Phase 2!`)
            }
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
            onOpenTrip={handleOpenTripFromMyTrips}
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
            <span>Crafted for effortless solo &amp; group adventures.</span>
          </div>
          <div className="font-mono-num">
            tripbuddy.app · Phase 2 Splitwise Beta
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      {buildingOverlay && (
        <BuildingTripModal
          destination={buildingOverlay.destination}
          days={buildingOverlay.days}
          stepIndex={buildingOverlay.stepIndex}
        />
      )}

      {showAddStopModal && (
        <AddStopModal
          dayNumber={(activeTrip.days[activeDayIndex]?.day ?? 1)}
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
