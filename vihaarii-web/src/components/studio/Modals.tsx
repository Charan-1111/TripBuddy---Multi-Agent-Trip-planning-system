"use client";

import { useEffect, useState } from "react";
import type {
  CurrencyCode,
  ExpenseItem,
  FlightOption,
  PlanningStatus,
  SquadMember,
  StayOption,
  ToastItem,
  TravelApiRequest,
} from "./types";
import {
  CURRENCY_OPTIONS,
  convertCurrencyToInr,
  formatMoney,
  getCurrencySymbol,
} from "./data";
import {
  getTripCityCenter,
  searchPhotonPlaces,
  type PhotonSuggestion,
} from "../../utils/mapGeo";
import { redactSensitiveData } from "../../utils/conversationStorage";
import { CheckIcon, CloseIcon, LogOutIcon, TripBuddyLogoSvg } from "./Artwork";

export function BuildingTripModal({
  prompt,
  planningStatus,
  elapsedSeconds,
  onCancel,
}: {
  prompt: string;
  planningStatus: PlanningStatus;
  elapsedSeconds: number;
  onCancel: () => void;
}) {
  const statusLabel =
    planningStatus === "updating"
      ? "Updating your travel plan..."
      : elapsedSeconds > 2.5
        ? "Planning your journey..."
        : "Understanding your trip...";
  const showColdStart = elapsedSeconds > 8.0;

  return (
    <div
      className="tb-backdrop tb-backdrop-dark backdrop-fade"
      role="dialog"
      aria-modal="true"
      aria-label="Planning your trip"
    >
      <div
        className="card-tactile rounded-3xl p-6 sm:p-8 text-center space-y-4 animate-in"
        style={{ maxWidth: 480, width: "100%" }}
      >
        <div className="tb-radar-wrap">
          <span className="radar-ring" aria-hidden="true" />
          <span className="radar-ring-delay" aria-hidden="true" />
          <div className="tb-loader-emblem-box shadow-md">
            <TripBuddyLogoSvg className="w-12 h-12" planeMotion="live" />
          </div>
        </div>

        <div>
          <h2 className="font-serif-display font-bold text-2xl text-primary m-0">
            {statusLabel}
          </h2>
          <p className="text-xs sm:text-sm text-secondary mt-1 mb-0">
            Waiting for Vihaarii backend response.
          </p>
        </div>

        <div className="tb-prompt-preview font-mono-num text-muted">
          {prompt}
        </div>

        <div className="tb-progress-track" style={{ height: 6 }}>
          <div className="tb-progress-indeterminate progress-shimmer" />
        </div>

        {showColdStart && (
          <div className="tb-coldstart-banner">
            Still working — the backend may be waking from a cold start or
            researching options.
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-muted pt-1">
          <span className="font-mono-num">
            Elapsed:{" "}
            <strong className="text-primary">
              {elapsedSeconds.toFixed(1)}s
            </strong>
          </span>
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-1.5 rounded-xl bg-subtle border border-warm hover:border-strong text-xs font-bold text-primary transition"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export function AddStopModal({
  dayNumber,
  destination,
  currency,
  onClose,
  onSubmit,
}: {
  dayNumber: number;
  destination?: string;
  currency: CurrencyCode;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    category: string;
    neighborhood: string;
    time: string;
    costInr: number;
    tip: string;
    lat?: number;
    lng?: number;
    resolvedName?: string;
  }) => void;
}) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Sightseeing");
  const [neighborhood, setNeighborhood] = useState("");
  const [time, setTime] = useState("16:00");
  const [amount, setAmount] = useState("800");
  const [tip, setTip] = useState("");
  const [lockedCoords, setLockedCoords] = useState<{
    lat: number;
    lng: number;
    resolvedName: string;
  } | null>(null);
  const [suggestions, setSuggestions] = useState<PhotonSuggestion[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const trimmed = title.trim();
    if (trimmed.length < 3 || lockedCoords?.resolvedName === trimmed) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setSearching(true);
      const biasCenter = getTripCityCenter(
        destination
          ? { destination, locationLabel: destination, title: destination, days: [] }
          : null,
      );
      void searchPhotonPlaces(trimmed, biasCenter, controller.signal)
        .then((items) => {
          if (!controller.signal.aborted) {
            setSuggestions(items);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [title, destination, lockedCoords]);

  const visibleSuggestions =
    title.trim().length >= 3 && !lockedCoords ? suggestions : [];
  const isSearching =
    searching && title.trim().length >= 3 && !lockedCoords;

  function handleSelectSuggestion(item: PhotonSuggestion) {
    setTitle(item.name);
    if (item.area) setNeighborhood(item.area);
    setLockedCoords({
      lat: item.lat,
      lng: item.lng,
      resolvedName: item.name,
    });
    setSuggestions([]);
    setSearching(false);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const raw = Math.max(0, Number(amount) || 0);
    const costInr = convertCurrencyToInr(raw, currency);
    onSubmit({
      title: title.trim(),
      category,
      neighborhood: neighborhood.trim() || "City Center",
      time: time.trim() || "16:00",
      costInr,
      tip: tip.trim() || "Added to your custom route.",
      ...(lockedCoords
        ? {
            lat: lockedCoords.lat,
            lng: lockedCoords.lng,
            resolvedName: lockedCoords.resolvedName,
          }
        : {}),
    });
  }

  return (
    <div className="tb-backdrop" onClick={onClose}>
      <div className="card-tactile tb-modal-card p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between pb-3 border-b border-warm">
          <h3 className="font-serif-display font-bold text-xl m-0">
            Add Stop to Day {dayNumber}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-transparent border-0 text-muted hover:text-primary"
            aria-label="Close"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="relative">
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="block text-xs font-bold">Place or Activity Title</label>
              {lockedCoords ? (
                <span className="text-10 font-mono-num font-bold px-2 py-0.5 rounded-full bg-teal-soft">
                  ✓ Coordinates locked
                </span>
              ) : isSearching ? (
                <span className="text-10 font-mono-num text-muted">Searching places…</span>
              ) : null}
            </div>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => {
                const nextTitle = e.target.value;
                setTitle(nextTitle);
                if (lockedCoords) setLockedCoords(null);
                if (nextTitle.trim().length < 3) {
                  setSuggestions([]);
                  setSearching(false);
                }
              }}
              placeholder="e.g., India Gate, Anjuna Beach, Arashiyama..."
              autoComplete="off"
              className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
            {visibleSuggestions.length > 0 && (
              <div className="geo-suggest-list" role="listbox" aria-label="Place suggestions">
                {visibleSuggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSuggestion(item)}
                    className="w-full text-left px-3 py-2 rounded-xl bg-transparent border-0 hover:bg-subtle transition flex flex-col gap-0.5"
                  >
                    <span className="text-xs font-bold text-primary truncate">{item.name}</span>
                    {item.area && (
                      <span className="text-11 text-muted truncate">{item.area}</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-tactile w-full rounded-xl px-3 py-2.5 text-sm"
              >
                <option>Sightseeing</option>
                <option>Food</option>
                <option>Culture</option>
                <option>Beach</option>
                <option>Adventure</option>
                <option>Shopping</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Neighborhood</label>
              <input
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="e.g., Higashiyama"
                className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Time</label>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="16:00"
                className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">
                Est. Cost ({getCurrencySymbol(currency)} {currency})
              </label>
              <input
                type="number"
                min={0}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Insider Tip</label>
            <input
              type="text"
              value={tip}
              onChange={(e) => setTip(e.target.value)}
              placeholder="Any booking or timing note..."
              className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-subtle border-0 text-xs font-bold text-primary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary px-5 py-2 rounded-xl text-xs">
              Add Stop
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CreatePollModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (question: string, option1: string, option2: string) => void;
}) {
  const [question, setQuestion] = useState("");
  const [opt1, setOpt1] = useState("");
  const [opt2, setOpt2] = useState("");

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim() || !opt1.trim() || !opt2.trim()) return;
    onSubmit(question.trim(), opt1.trim(), opt2.trim());
  }

  return (
    <div className="tb-backdrop" onClick={onClose}>
      <div className="card-tactile tb-modal-card p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between pb-3 border-b border-warm">
          <h3 className="font-serif-display font-bold text-xl m-0">Create Poll</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-transparent border-0 text-muted hover:text-primary"
            aria-label="Close"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold mb-1">Question</label>
            <input
              type="text"
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., Sunset cruise or beach shack?"
              className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Option 1</label>
            <input
              type="text"
              required
              value={opt1}
              onChange={(e) => setOpt1(e.target.value)}
              placeholder="Sunset Cruise"
              className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Option 2</label>
            <input
              type="text"
              required
              value={opt2}
              onChange={(e) => setOpt2(e.target.value)}
              placeholder="Beach Shack Dinner"
              className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-subtle border-0 text-xs font-bold text-primary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary px-5 py-2 rounded-xl text-xs">
              Publish Poll
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function LogExpenseModal({
  squad,
  currency,
  onClose,
  onSubmit,
}: {
  squad: SquadMember[];
  currency: CurrencyCode;
  onClose: () => void;
  onSubmit: (expense: Omit<ExpenseItem, "id">) => void;
}) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("4000");
  const [category, setCategory] = useState<ExpenseItem["category"]>("Food");
  const [paidById, setPaidById] = useState(squad[0]?.id ?? "m1");
  const [splitMode, setSplitMode] = useState<ExpenseItem["splitMode"]>("Equal Split");
  const [participantIds, setParticipantIds] = useState<string[]>(squad.map((m) => m.id));

  function toggleParticipant(id: string) {
    setParticipantIds((curr) =>
      curr.includes(id)
        ? curr.length > 1
          ? curr.filter((x) => x !== id)
          : curr
        : [...curr, id],
    );
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const raw = Math.max(1, Number(amount) || 0);
    const amountInr = convertCurrencyToInr(raw, currency);
    onSubmit({
      title: title.trim(),
      amountInr,
      category,
      paidById,
      splitMode,
      participantIds,
    });
  }

  return (
    <div className="tb-backdrop" onClick={onClose}>
      <div className="card-tactile tb-modal-card p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between pb-3 border-b border-warm">
          <h3 className="font-serif-display font-bold text-xl m-0">
            Log Group Expense
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-transparent border-0 text-muted hover:text-primary"
            aria-label="Close"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold mb-1">Expense Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Sunset Yacht & Snacks"
              className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">
                Amount ({getCurrencySymbol(currency)} {currency})
              </label>
              <input
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseItem["category"])}
                className="input-tactile w-full rounded-xl px-3 py-2.5 text-sm"
              >
                <option value="Food">Food</option>
                <option value="Flights">Flights</option>
                <option value="Stays">Stays</option>
                <option value="Activities">Activities</option>
                <option value="Transport">Transport</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Paid By</label>
              <select
                value={paidById}
                onChange={(e) => setPaidById(e.target.value)}
                className="input-tactile w-full rounded-xl px-3 py-2.5 text-sm"
              >
                {squad.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Split Mode</label>
              <select
                value={splitMode}
                onChange={(e) => setSplitMode(e.target.value as ExpenseItem["splitMode"])}
                className="input-tactile w-full rounded-xl px-3 py-2.5 text-sm"
              >
                <option value="Equal Split">Equal Split</option>
                <option value="Custom Split">Custom Split</option>
              </select>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-subtle/60 border border-warm space-y-2">
            <div className="text-xs font-bold">Select Participants</div>
            <div className="flex flex-wrap gap-2">
              {squad.map((m) => {
                const checked = participantIds.includes(m.id);
                return (
                  <label
                    key={m.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface border border-warm text-xs font-semibold cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleParticipant(m.id)}
                      style={{ accentColor: "var(--accent-primary)" }}
                    />
                    <span>{m.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-subtle border-0 text-xs font-bold text-primary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary px-5 py-2 rounded-xl text-xs">
              Save Expense
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PublishReviewModal({
  initialDestination,
  onClose,
  onSubmit,
}: {
  initialDestination: string;
  onClose: () => void;
  onSubmit: (data: {
    destination: string;
    vibe: "Beaches" | "Culture" | "Mountains";
    rating: number;
    title: string;
    story: string;
    gemName: string;
    gemTip: string;
  }) => void;
}) {
  const [destination, setDestination] = useState(initialDestination);
  const [vibe, setVibe] = useState<"Beaches" | "Culture" | "Mountains">("Beaches");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [story, setStory] = useState("");
  const [gemName, setGemName] = useState("");
  const [gemTip, setGemTip] = useState("");

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!destination.trim() || !title.trim()) return;
    onSubmit({
      destination: destination.trim(),
      vibe,
      rating,
      title: title.trim(),
      story: story.trim() || "A memorable journey curated with Vihaarii.",
      gemName: gemName.trim(),
      gemTip: gemTip.trim(),
    });
  }

  return (
    <div className="tb-backdrop" onClick={onClose}>
      <div className="card-tactile tb-modal-card p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between pb-3 border-b border-warm">
          <h3 className="font-serif-display font-bold text-xl m-0">
            Publish Trip Review
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-transparent border-0 text-muted hover:text-primary"
            aria-label="Close"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Destination</label>
              <input
                type="text"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g., Udaipur, India"
                className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Vibe</label>
              <select
                value={vibe}
                onChange={(e) =>
                  setVibe(e.target.value as "Beaches" | "Culture" | "Mountains")
                }
                className="input-tactile w-full rounded-xl px-3 py-2.5 text-sm"
              >
                <option value="Beaches">Beaches</option>
                <option value="Culture">Culture</option>
                <option value="Mountains">Mountains</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5">Rating</label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`w-9 h-9 rounded-xl border-0 text-base transition ${
                    star <= rating
                      ? "bg-amber-soft text-amber"
                      : "bg-subtle text-muted"
                  }`}
                  aria-label={`${star} stars`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Review Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Unforgettable lakeside sunsets"
              className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Your Story</label>
            <textarea
              rows={3}
              value={story}
              onChange={(e) => setStory(e.target.value)}
              placeholder="Share highlights, timing tips, or stay feedback..."
              className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-subtle/60 border border-warm space-y-2">
            <div className="text-xs font-bold">Recommend a Hidden Gem</div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={gemName}
                onChange={(e) => setGemName(e.target.value)}
                placeholder="Place Name"
                className="input-tactile w-full rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={gemTip}
                onChange={(e) => setGemTip(e.target.value)}
                placeholder="Short Tip"
                className="input-tactile w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-subtle border-0 text-xs font-bold text-primary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary px-5 py-2 rounded-xl text-xs">
              Publish Review
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function FlightCompareDrawer({
  options,
  selectedId,
  currency,
  onSelect,
  onClose,
}: {
  options: FlightOption[];
  selectedId: string;
  currency: CurrencyCode;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="tb-drawer-backdrop" onClick={onClose}>
      <div className="tb-drawer-panel drawer-slide" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between pb-3 border-b border-warm">
          <div>
            <h3 className="font-serif-display font-bold text-xl m-0">
              Compare &amp; Swap Flight
            </h3>
            <p className="text-xs text-muted m-0 mt-0.5">
              Updates budget &amp; Group Consensus live
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-transparent border-0 text-muted hover:text-primary"
            aria-label="Close"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          {options.map((f) => {
            const selected = f.id === selectedId;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onSelect(f.id)}
                className={`w-full text-left card-tactile rounded-2xl p-4 space-y-2 transition ${
                  selected ? "tb-drawer-selected" : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-10 font-bold uppercase bg-teal-soft">
                    {f.badge}
                  </span>
                  <span className="font-mono-num font-bold text-base text-primary">
                    {formatMoney(f.pricePerPersonInr, currency)}/p
                  </span>
                </div>
                <div className="font-bold text-sm text-primary">
                  {f.airline} · {f.flightNumber}
                </div>
                <div className="text-xs font-mono-num text-secondary">
                  {f.depCode} {f.depTime} → {f.arrCode} {f.arrTime} ({f.duration} · {f.stopsLabel})
                </div>
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-muted">{f.baggage}</span>
                  <span className={`font-bold ${selected ? "text-accent" : "text-primary"}`}>
                    {selected ? "✓ Selected" : "Select"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function StayCompareDrawer({
  options,
  selectedId,
  currency,
  onSelect,
  onClose,
}: {
  options: StayOption[];
  selectedId: string;
  currency: CurrencyCode;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="tb-drawer-backdrop" onClick={onClose}>
      <div className="tb-drawer-panel drawer-slide" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between pb-3 border-b border-warm">
          <div>
            <h3 className="font-serif-display font-bold text-xl m-0">
              Compare &amp; Swap Stay
            </h3>
            <p className="text-xs text-muted m-0 mt-0.5">
              Updates budget &amp; Group Consensus live
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-transparent border-0 text-muted hover:text-primary"
            aria-label="Close"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          {options.map((s) => {
            const selected = s.id === selectedId;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelect(s.id)}
                className={`w-full text-left card-tactile rounded-2xl p-4 space-y-2 transition ${
                  selected ? "tb-drawer-selected" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm text-primary">{s.name}</div>
                    <div className="text-xs text-muted">
                      {s.neighborhood}
                      {s.rating !== null ? ` · ★ ${s.rating.toFixed(1)}` : ""}
                    </div>
                  </div>
                  <span className="font-mono-num font-bold text-sm text-primary shrink-0">
                    {s.pricePerNightInr !== null
                      ? `${formatMoney(s.pricePerNightInr, currency)}/nt`
                      : "Price N/A"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-secondary">{s.roomType}</span>
                  <span className={`font-bold ${selected ? "text-accent" : "text-primary"}`}>
                    {selected ? "✓ Selected" : "Select"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function ApiErrorModal({
  errorMessage,
  payload,
  onClose,
  onRetry,
  onCopyJson,
}: {
  errorMessage: string;
  payload: TravelApiRequest;
  onClose: () => void;
  onRetry: () => void;
  onCopyJson: (text: string) => void;
}) {
  const redactedPayload = redactSensitiveData(payload);
  const payloadStr = JSON.stringify(redactedPayload, null, 2);

  return (
    <div className="tb-backdrop" onClick={onClose}>
      <div
        className="card-tactile tb-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-warm flex items-center justify-between">
          <div>
            <span className="text-10 font-mono-num font-bold uppercase px-2 py-0.5 rounded-full bg-amber-soft text-amber">
              Request Notice
            </span>
            <h3 className="font-serif-display font-bold text-xl m-0 mt-1">
              Unable to Complete Request
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-transparent border-0 text-muted hover:text-primary"
            aria-label="Close"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs sm:text-sm">
          <div className="p-3.5 rounded-2xl bg-subtle border border-warm text-secondary leading-relaxed">
            <strong className="text-primary">Details:</strong> {errorMessage}
            <span className="text-xs text-muted block mt-1">
              Your conversation history and entered details have been preserved.
              You can retry the request or continue editing your prompt.
            </span>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-11 font-mono-num font-bold uppercase text-muted">
                Request Payload Sent
              </span>
              <button
                type="button"
                onClick={() => onCopyJson(payloadStr)}
                className="text-xs font-bold text-accent bg-transparent border-0 p-0 hover:underline"
              >
                Copy JSON
              </button>
            </div>
            <pre className="tb-json-pre font-mono-num">{payloadStr}</pre>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-warm">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-subtle border border-warm hover:border-strong text-xs font-bold text-primary transition"
            >
              Return to Conversation
            </button>
            <button
              type="button"
              onClick={onRetry}
              className="btn-primary px-4 py-2.5 rounded-xl text-xs"
            >
              Retry Live API
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CurrencyModal({
  currency,
  onSelect,
  onClose,
}: {
  currency: CurrencyCode;
  onSelect: (code: CurrencyCode) => void;
  onClose: () => void;
}) {
  return (
    <div
      className="tb-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Select display currency"
      onClick={onClose}
    >
      <div
        className="card-tactile tb-modal-card p-6 space-y-4"
        style={{ maxWidth: 520 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-warm">
          <div>
            <p className="text-10 font-mono-num font-bold uppercase tracking-wider text-accent m-0">
              Display Currency
            </p>
            <h3 className="font-serif-display font-bold text-xl m-0 mt-0.5">
              Choose Trip Currency
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-transparent border-0 text-muted hover:text-primary"
            aria-label="Close currency selector"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-secondary m-0">
          Estimated budgets, itinerary costs, and expense splits convert live across 10 supported currencies.
        </p>

        <div className="tb-currency-grid">
          {CURRENCY_OPTIONS.map((opt) => {
            const isActive = opt.code === currency;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => {
                  onSelect(opt.code);
                  onClose();
                }}
                className={`tb-currency-option chip-press ${isActive ? "is-active" : ""}`}
                aria-pressed={isActive}
              >
                <span className="tb-currency-symbol font-mono-num">
                  {opt.flag}
                </span>
                <span className="flex-1 min-w-0 text-left">
                  <span className="block text-xs font-extrabold text-primary">
                    {opt.code} · {opt.symbol}
                  </span>
                  <span className="block text-11 text-muted truncate">
                    {opt.name}
                  </span>
                </span>
                {isActive && (
                  <span className="text-accent flex items-center shrink-0">
                    <CheckIcon className="w-4 h-4" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AddFriendModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (data: { name: string; handle: string; homeCity: string }) => void;
}) {
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [homeCity, setHomeCity] = useState("");

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !handle.trim()) return;
    onSubmit({
      name: name.trim(),
      handle: handle.trim(),
      homeCity: homeCity.trim() || "India",
    });
  }

  return (
    <div
      className="tb-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Add Travel Buddy"
      onClick={onClose}
    >
      <div
        className="card-tactile tb-modal-card p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-warm">
          <h3 className="font-serif-display font-bold text-xl m-0">
            Add Travel Buddy
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-transparent border-0 text-muted hover:text-primary"
            aria-label="Close"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="tb-af-name" className="block text-xs font-bold mb-1">
              Full Name
            </label>
            <input
              id="tb-af-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Siddharth Nair"
              className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="tb-af-handle" className="block text-xs font-bold mb-1">
                Handle or Email
              </label>
              <input
                id="tb-af-handle"
                type="text"
                required
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="@siddharth.n"
                className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
              />
            </div>
            <div>
              <label htmlFor="tb-af-city" className="block text-xs font-bold mb-1">
                City
              </label>
              <input
                id="tb-af-city"
                type="text"
                value={homeCity}
                onChange={(e) => setHomeCity(e.target.value)}
                placeholder="Mumbai"
                className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="chip-press px-4 py-2.5 rounded-xl bg-subtle border border-warm text-xs font-bold text-primary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary btn-sheen px-5 py-2.5 rounded-xl text-xs font-bold"
            >
              Send Invite
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function LogoutModal({
  userName,
  onClose,
  onConfirm,
}: {
  userName: string;
  onClose: () => void;
  onConfirm: (clearLocal: boolean) => void;
}) {
  const [clearLocal, setClearLocal] = useState(false);

  return (
    <div
      className="tb-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Log out confirmation"
      onClick={onClose}
    >
      <div
        className="card-tactile tb-modal-card p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-warm">
          <h3 className="font-serif-display font-bold text-xl m-0">
            Log out?
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-transparent border-0 text-muted hover:text-primary"
            aria-label="Close"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-secondary m-0 leading-relaxed">
          You&apos;ll be signed out of{" "}
          <strong className="text-primary">{userName}</strong> on this device.
          Your saved trips will stay right where you left them.
        </p>

        <label className="p-3.5 rounded-2xl bg-canvas border border-warm flex items-start gap-2.5 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={clearLocal}
            onChange={(e) => setClearLocal(e.target.checked)}
            className="mt-0.5"
          />
          <span className="text-secondary">
            Also clear my AI chat history and saved currency choice
          </span>
        </label>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="chip-press px-5 py-2.5 rounded-full bg-subtle border border-warm text-xs font-bold text-primary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(clearLocal)}
            className="tb-danger-solid chip-press px-5 py-2.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <LogOutIcon className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToastStack({ toasts }: { toasts: ToastItem[] }) {
  return (
    <div id="toast-root" className="tb-toast-root" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="tb-toast animate-in">
          <span className="text-teal flex items-center shrink-0">
            <CheckIcon className="w-3.5 h-3.5" />
          </span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
