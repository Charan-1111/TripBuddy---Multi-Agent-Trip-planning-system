"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CurrencyCode, StopItem, Trip } from "./types";
import { formatMoney } from "./data";
import {
  hasValidCoords,
  loadGeoCache,
  looksLikeHotelAnchor,
  resolveMissingCoordsAsync,
  type GeoCacheHit,
  type GeoCacheMap,
} from "../../utils/mapGeo";
import {
  buildGoogleMapsLegUrl,
  estimateDayRouteSync,
  fetchOsrmRouteForDay,
  formatDurationShort,
  getLegCacheKey,
  type RouteCacheMap,
} from "../../utils/mapRouting";
import {
  BedAnchorIcon,
  CarIcon,
  ExternalLinkIcon,
  SparkleIcon,
  TrashIcon,
  WalkIcon,
} from "./Artwork";

const RouteMap = dynamic(() => import("./RouteMap"), {
  ssr: false,
  loading: () => (
    <div className="card-tactile rounded-3xl overflow-hidden tb-map-card">
      <div className="tb-map-header">
        <span className="font-bold text-sm text-primary">Interactive Route Map</span>
        <span className="text-xs font-mono-num text-muted">Loading…</span>
      </div>
      <div className="vh-map-shell">
        <div className="vh-map-canvas flex items-center justify-center text-xs text-muted">
          Preparing map engine…
        </div>
      </div>
    </div>
  ),
});

interface ItineraryTabProps {
  trip: Trip;
  activeDayIndex: number;
  onSelectDay: (idx: number) => void;
  onAddDay: () => void;
  onOpenAddStopModal: () => void;
  onQuickRefine: (instruction: string) => void;
  onQuickRefineAi: (instruction: string) => void;
  selectedStopId: string;
  onSelectStop: (id: string) => void;
  onToggleStopBooked: (dayIndex: number, stopId: string) => void;
  onMoveStop: (dayIndex: number, stopId: string, dir: -1 | 1) => void;
  onDeleteStop: (dayIndex: number, stopId: string) => void;
  onToggleRecommendation: (recId: string) => void;
  onOptimizeDay: (dayIndex: number) => void;
  onMergeStopCoords: (
    tripId: string,
    coordsByStopId: Record<string, GeoCacheHit>,
  ) => void;
  hasBookingsSection?: boolean;
  onViewBookings?: () => void;
  currency: CurrencyCode;
}

export function ItineraryTab({
  trip,
  activeDayIndex,
  onSelectDay,
  onAddDay,
  onOpenAddStopModal,
  onQuickRefine,
  onQuickRefineAi,
  selectedStopId,
  onSelectStop,
  onToggleStopBooked,
  onMoveStop,
  onDeleteStop,
  onToggleRecommendation,
  onOptimizeDay,
  onMergeStopCoords,
  hasBookingsSection = false,
  onViewBookings,
  currency,
}: ItineraryTabProps) {
  const [refineInput, setRefineInput] = useState("");
  const [mobileView, setMobileView] = useState<"timeline" | "map">("timeline");
  const [routeCache, setRouteCache] = useState<RouteCacheMap>({});
  const [focusNonce, setFocusNonce] = useState(0);

  const dayPillRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const stopCardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const geoCacheRef = useRef<GeoCacheMap | null>(null);
  const lastClickedFromCardRef = useRef<string | null>(null);

  const currentDay = trip.days[activeDayIndex] ?? trip.days[0];
  const stops: StopItem[] = useMemo(() => currentDay?.stops ?? [], [currentDay]);
  const recs = trip.recommendations ?? [];
  const readyCount = recs.filter((r) => r.done).length;
  const legKey = useMemo(() => getLegCacheKey(currentDay), [currentDay]);

  const activeDayRoute = useMemo(
    () => estimateDayRouteSync(currentDay, routeCache),
    [currentDay, routeCache],
  );

  // Fetch OSRM driving route + leg timings when active day coordinates change
  useEffect(() => {
    if (!currentDay || !legKey || routeCache[legKey]) return;
    const controller = new AbortController();
    let active = true;

    void fetchOsrmRouteForDay(currentDay, controller.signal).then((res) => {
      if (!active || !res) return;
      setRouteCache((prev) => ({
        ...prev,
        [res.key]: res,
      }));
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [currentDay, legKey, routeCache]);

  // Background Photon geocoding for any unmapped non-vague stops
  const unmappedSignature = useMemo(
    () =>
      trip.days
        .flatMap((d) =>
          d.stops.filter((s) => !hasValidCoords(s)).map((s) => s.id),
        )
        .join(","),
    [trip.days],
  );

  useEffect(() => {
    if (!unmappedSignature) return;
    const controller = new AbortController();
    if (geoCacheRef.current === null) {
      geoCacheRef.current = loadGeoCache();
    }

    void resolveMissingCoordsAsync(
      trip,
      geoCacheRef.current,
      controller.signal,
    ).then(({ resolvedByStopId, geoCache }) => {
      geoCacheRef.current = geoCache;
      if (
        !controller.signal.aborted &&
        Object.keys(resolvedByStopId).length > 0
      ) {
        onMergeStopCoords(trip.id, resolvedByStopId);
      }
    });

    return () => {
      controller.abort();
    };
  }, [trip, unmappedSignature, onMergeStopCoords]);

  // Scroll timeline card into view when a stop is chosen from a map pin click
  useEffect(() => {
    if (!selectedStopId) return;
    if (lastClickedFromCardRef.current === selectedStopId) {
      lastClickedFromCardRef.current = null;
      return;
    }
    stopCardRefs.current[selectedStopId]?.scrollIntoView?.({
      behavior: "smooth",
      block: "nearest",
    });
  }, [selectedStopId]);

  function handleDayClick(idx: number) {
    onSelectDay(idx);
    dayPillRefs.current[idx]?.scrollIntoView?.({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }

  function handleStopCardClick(stopId: string) {
    lastClickedFromCardRef.current = stopId;
    onSelectStop(stopId);
    setFocusNonce((n) => n + 1);
  }

  function submitRefine() {
    const trimmed = refineInput.trim();
    if (!trimmed) return;
    onQuickRefineAi(trimmed);
    setRefineInput("");
  }

  if (trip.days.length === 0) {
    return (
      <div className="space-y-5">
        <div className="card-tactile rounded-3xl p-6 sm:p-8 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-soft text-amber text-11 font-mono-num font-bold">
            Itinerary validation pending
          </div>
          <div className="space-y-1.5">
            <h3 className="font-serif-display font-bold text-xl sm:text-2xl text-primary m-0">
              Day-by-day itinerary not finalized yet for {trip.destination}
            </h3>
            <p className="text-xs sm:text-sm text-secondary m-0 leading-relaxed max-w-2xl">
              The backend returned your trip requirements
              {hasBookingsSection ? " along with flight & stay research" : ""},
              but could not validate a day-by-day schedule on this turn. You can
              retry generating the itinerary now, review Flights &amp; Stays, or
              add days manually.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() =>
                onQuickRefineAi(
                  "Generate a complete validated day-by-day itinerary",
                )
              }
              className="btn-primary px-4 py-2.5 rounded-xl text-xs font-bold"
            >
              Retry Itinerary Generation
            </button>
            {hasBookingsSection && onViewBookings && (
              <button
                type="button"
                onClick={onViewBookings}
                className="px-4 py-2.5 rounded-xl bg-surface border border-warm hover:border-strong text-xs font-bold text-primary transition"
              >
                View Flights &amp; Stays Research →
              </button>
            )}
            <button
              type="button"
              onClick={onAddDay}
              className="px-4 py-2.5 rounded-xl bg-subtle border border-warm hover:border-strong text-xs font-bold text-primary transition"
            >
              + Add Day Manually
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Day Selector & Actions */}
      <div className="tb-day-bar">
        <div className="tb-day-pills no-scrollbar">
          {trip.days.map((d, idx) => (
            <button
              key={d.day}
              ref={(el) => {
                dayPillRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => handleDayClick(idx)}
              className={`tb-day-pill chip-press font-mono-num ${idx === activeDayIndex ? "is-active" : ""}`}
            >
              Day {d.day}
            </button>
          ))}
          <button
            type="button"
            onClick={onAddDay}
            className="px-4 py-2 rounded-full text-xs font-bold bg-subtle border border-warm text-primary hover:border-strong transition"
          >
            + Add Day
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenAddStopModal}
          className="px-4 py-2 rounded-xl bg-surface border border-warm text-xs font-bold text-primary hover:border-strong transition shadow-xs"
        >
          + Add Stop
        </button>
      </div>

      {/* Day Theme Summary Card */}
      {currentDay && (
        <div className="card-tactile rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-10 font-mono-num uppercase text-muted">
              Day {currentDay.day} {currentDay.date ?? "Theme"}
            </div>
            <h3 className="font-serif-display font-bold text-lg text-primary m-0">
              {currentDay.title}
            </h3>
          </div>
          <span className="text-xs font-mono-num px-2.5 py-1 rounded-full bg-subtle text-secondary shrink-0">
            {stops.length} {stops.length === 1 ? "stop" : "stops"}
          </span>
        </div>
      )}

      {trip.budgetAssessment && (
        <aside className="card-tactile rounded-xl p-4 text-sm" aria-label="Group costs">
          <strong>Group costs in {trip.budgetAssessment.currency}</strong>
          {trip.budgetAssessment.status !== "UNKNOWN" && (
            <p>
              Known subtotal {trip.budgetAssessment.known_cost} · Verified {trip.budgetAssessment.verified_cost}
              {" · "}Estimated {trip.budgetAssessment.estimated_cost}
            </p>
          )}
          {!!trip.budgetAssessment.missing_categories.length && (
            <p>Full cost unknown. Missing prices for {trip.budgetAssessment.missing_categories.join(", ").replaceAll("_", " ")}.</p>
          )}
          {trip.budgetAssessment.remaining_budget !== null && (
            <p>Remaining after listed costs {trip.budgetAssessment.remaining_budget}</p>
          )}
          {trip.budgetAssessment.budget_exceeded_by !== null && (
            <p>Over budget by at least {trip.budgetAssessment.budget_exceeded_by}</p>
          )}
        </aside>
      )}

      {!!trip.scheduleWarnings?.length && (
        <aside className="rounded-xl bg-amber-soft p-3 text-sm" aria-label="Schedule checks">
          {trip.scheduleWarnings.map((warning) => <p key={warning}>{warning}</p>)}
        </aside>
      )}

      {/* Mobile/Tablet Segmented Switcher: Timeline vs Route Map (< 1024px) */}
      <div
        className="tb-mobile-itin-toggle"
        role="tablist"
        aria-label="Itinerary or Route Map"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === "timeline"}
          onClick={() => setMobileView("timeline")}
          className={`tb-mode-btn h-10 text-xs ${mobileView === "timeline" ? "is-active" : ""}`}
        >
          Timeline ({stops.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileView === "map"}
          onClick={() => setMobileView("map")}
          className={`tb-mode-btn h-10 text-xs ${mobileView === "map" ? "is-active" : ""}`}
        >
          Route Map
        </button>
      </div>

      {/* Stops List + Interactive Dual-Engine Route Map */}
      <div className="tb-itinerary-grid">
        <div
          className={`tb-itin-timeline-col space-y-4 ${mobileView !== "timeline" ? "is-mobile-hidden" : ""}`}
        >
          <div key={activeDayIndex} className="tb-day-enter">
            {stops.length === 0 ? (
              <div className="card-tactile rounded-2xl p-6 text-center text-sm text-secondary">
                No stops scheduled for Day {currentDay?.day}. Use{" "}
                <strong>+ Add Stop</strong> or Quick Refine below.
              </div>
            ) : (
              stops.map((stop, idx) => {
                const isSelected = (selectedStopId || stops[0]?.id) === stop.id;
                const mapped = hasValidCoords(stop);
                const isHotel = looksLikeHotelAnchor(stop);
                const nextStop = stops[idx + 1];
                const route = stop.routeToNext;
                const matchedRoute = route && stop.sourceIds?.includes(route.origin_place_id)
                  && nextStop?.sourceIds?.includes(route.destination_place_id) ? route : null;
                const leg =
                  nextStop &&
                  activeDayRoute.legs.find(
                    (l) => l.fromStopId === stop.id && l.toStopId === nextStop.id,
                  );
                const legMapsUrl =
                  nextStop && leg && !leg.samePlace
                    ? buildGoogleMapsLegUrl(stop, nextStop, leg.mode)
                    : null;

                return (
                  <div key={stop.id}>
                    <div
                      ref={(el) => {
                        stopCardRefs.current[stop.id] = el;
                      }}
                      onClick={() => handleStopCardClick(stop.id)}
                      onMouseEnter={() => {
                        lastClickedFromCardRef.current = stop.id;
                        onSelectStop(stop.id);
                      }}
                      className={`card-tactile tb-stop-card ${isSelected ? "is-selected" : ""}`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`tb-stop-num font-mono-num ${isSelected ? "is-selected" : ""}`}
                        >
                          {isHotel ? <BedAnchorIcon className="w-3.5 h-3.5 text-teal" /> : idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono-num font-bold text-accent">
                              {stop.time}
                              {stop.durationMinutes && ` · ${stop.durationMinutes} min`}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-teal-soft font-bold text-10">
                              {stop.category}
                            </span>
                            <span className="text-muted">{stop.neighborhood}</span>
                            {!mapped && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-soft font-bold text-10">
                                Unmapped
                              </span>
                            )}
                          </div>
                          <h3 className="font-bold text-sm sm:text-base text-primary mt-1 mb-0">
                            {stop.title}
                          </h3>
                          <p className="text-xs text-secondary mt-1 mb-0">
                            💡 {stop.tip}
                            {stop.overnight ? (
                              <span className="block">
                                Overnight · {stop.overnight.departure} → {stop.overnight.arrival}
                              </span>
                            ) : (
                              stop.durationMinutes && stop.hoursApplicable !== false && !stop.hoursChecked && " · Check opening hours"
                            )}
                            {!stop.overnight && stop.hoursApplicable !== false && stop.durationMinutes && (
                              <span className="block">
                                {stop.durationStatus === "MINIMUM_CHECKED"
                                  ? "Minimum visit time checked"
                                  : "Visit duration is an unverified estimate"}
                              </span>
                            )}
                            {stop.durationWarning && (
                              <span className="block font-semibold">{stop.durationWarning}</span>
                            )}
                            {!!stop.sourceIds?.length && (
                              <span className="block">Source · Venue data</span>
                            )}
                            {!!stop.travelMinutesToNext && (
                              <span className="block">
                                {stop.travelMinutesToNext} min transfer buffer
                                {matchedRoute ? " (includes estimated travel)" : " (unverified estimate)"}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <span className="font-mono-num font-bold text-xs sm:text-sm text-primary">
                          {stop.costInr === null
                            ? "Est. unknown"
                            : stop.costInr === 0
                              ? "Free"
                              : formatMoney(stop.costInr, currency)}
                          {stop.perPersonCost != null && (
                            <span className="block text-muted">
                              {formatMoney(stop.perPersonCost, currency)} per person
                            </span>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleStopBooked(activeDayIndex, stop.id);
                          }}
                          className={`tb-booked-pill ${stop.booked ? "is-booked" : ""}`}
                        >
                          {stop.booked ? "✓ Booked" : "Book"}
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              onMoveStop(activeDayIndex, stop.id, -1);
                            }}
                            className="tb-icon-mini-btn"
                            aria-label="Move stop up"
                            title="Move up"
                          >
                            ⌃
                          </button>
                          <button
                            type="button"
                            disabled={idx === stops.length - 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              onMoveStop(activeDayIndex, stop.id, 1);
                            }}
                            className="tb-icon-mini-btn"
                            aria-label="Move stop down"
                            title="Move down"
                          >
                            ⌄
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteStop(activeDayIndex, stop.id);
                            }}
                            className="tb-icon-mini-btn hover:text-red-500"
                            aria-label="Delete stop"
                            title="Delete stop"
                          >
                            <TrashIcon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Timeline Route Leg Connector */}
                    {nextStop && (
                      <div className="route-leg-connector">
                        <span className="route-leg-stem" aria-hidden="true" />
                        {matchedRoute ? (
                          <span className="text-xs font-medium text-secondary bg-surface px-2 py-1">
                            Estimated {matchedRoute.travel_mode.toLowerCase()} ·{" "}
                            {Math.ceil(matchedRoute.duration_seconds / 60)} min ·{" "}
                            {(matchedRoute.distance_meters / 1000).toFixed(1)} km
                          </span>
                        ) : leg ? (
                          leg.samePlace ? (
                            <div className="inline-flex items-center gap-1.5 text-11 font-medium text-teal bg-surface px-2.5 py-0.5 rounded-full border border-warm relative">
                              <BedAnchorIcon className="w-3.5 h-3.5" />
                              <span>Same stay location</span>
                            </div>
                          ) : (
                            <>
                              <div className="inline-flex items-center gap-1.5 text-11 font-mono-num text-secondary bg-surface px-2.5 py-0.5 rounded-full border border-warm relative">
                                {leg.mode === "walking" ? (
                                  <WalkIcon className="w-3.5 h-3.5 text-teal" />
                                ) : (
                                  <CarIcon className="w-3.5 h-3.5 text-accent" />
                                )}
                                <span className="font-bold text-primary">
                                  Est. {formatDurationShort(leg.durationMinutes)}
                                </span>
                                <span className="text-muted">· {leg.distanceKm} km</span>
                              </div>
                              {legMapsUrl && (
                                <a
                                  href={legMapsUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-11 font-bold text-accent hover:underline inline-flex items-center gap-1 shrink-0"
                                >
                                  <span>Directions</span>
                                  <ExternalLinkIcon className="w-3 h-3" />
                                </a>
                              )}
                            </>
                          )
                        ) : (
                          <div className="text-11 text-muted bg-surface px-2.5 py-0.5 rounded-full border border-warm relative">
                            Travel time unverified
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Interactive AI Recommendations Checklist */}
          {recs.length > 0 && (
            <div className="card-tactile rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal">
                  <SparkleIcon className="w-4 h-4" />
                  <span>Smart Travel Tips Checklist</span>
                </span>
                <span className="text-11 font-mono-num text-muted">
                  {readyCount}/{recs.length} ready
                </span>
              </div>
              <div className="space-y-1.5">
                {recs.map((rec) => (
                  <label key={rec.id} className="tb-rec-item">
                    <input
                      type="checkbox"
                      checked={rec.done}
                      onChange={() => onToggleRecommendation(rec.id)}
                      style={{ accentColor: "var(--accent-primary)" }}
                    />
                    <span className={rec.done ? "line-through text-muted" : "text-primary"}>
                      {rec.text}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Trip Buddy Quick Refine & AI Refinement */}
          <div className="card-tactile tb-refine-card">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-accent">
                <SparkleIcon className="w-4 h-4" />
                <span>Quick Refine:</span>
              </span>
              <button
                type="button"
                onClick={() => onQuickRefine("+ Sunset Spot")}
                className="px-3 py-1 rounded-full bg-subtle border border-warm text-xs font-bold text-primary hover:border-strong transition"
              >
                + Sunset Spot
              </button>
              <button
                type="button"
                onClick={() => onQuickRefine("+ Local Food Gem")}
                className="px-3 py-1 rounded-full bg-subtle border border-warm text-xs font-bold text-primary hover:border-strong transition"
              >
                + Local Food Gem
              </button>
              <button
                type="button"
                onClick={() => onQuickRefine("Lighten Schedule")}
                className="px-3 py-1 rounded-full bg-subtle border border-warm text-xs font-bold text-primary hover:border-strong transition"
              >
                Lighten Schedule
              </button>
            </div>

            <form
              autoComplete="off"
              onSubmit={(e) => {
                e.preventDefault();
                submitRefine();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                autoComplete="off"
                aria-autocomplete="none"
                value={refineInput}
                onChange={(e) => setRefineInput(e.target.value)}
                placeholder={`Ask Vihaarii AI to refine Day ${currentDay?.day ?? 1}... e.g., Add a sunset cafe`}
                className="input-tactile flex-1 min-w-0 rounded-xl px-3.5 py-2 text-xs sm:text-sm"
              />
              <button
                type="submit"
                className="btn-primary px-4 py-2 rounded-xl text-xs shrink-0"
              >
                Refine via AI
              </button>
            </form>
          </div>
        </div>

        <div
          className={`tb-itin-map-col ${mobileView !== "map" ? "is-mobile-hidden" : ""}`}
        >
          <RouteMap
            trip={trip}
            activeDayIndex={activeDayIndex}
            selectedStopId={selectedStopId || stops[0]?.id || ""}
            currency={currency}
            routeCache={routeCache}
            focusNonce={focusNonce}
            onSelectStop={onSelectStop}
            onSelectDay={handleDayClick}
            onOptimizeDay={onOptimizeDay}
          />
        </div>
      </div>
    </div>
  );
}
