"use client";

import { useState } from "react";
import type { CurrencyCode, StopItem, Trip } from "./types";
import { formatMoney } from "./data";
import { InteractiveRouteMap, SparkleIcon, TrashIcon } from "./Artwork";

interface ItineraryTabProps {
  trip: Trip;
  activeDayIndex: number;
  onSelectDay: (idx: number) => void;
  onAddDay: () => void;
  onOpenAddStopModal: () => void;
  onQuickRefine: (instruction: string) => void;
  selectedStopId: string;
  onSelectStop: (id: string) => void;
  onToggleStopBooked: (dayIndex: number, stopId: string) => void;
  onMoveStop: (dayIndex: number, stopId: string, dir: -1 | 1) => void;
  onDeleteStop: (dayIndex: number, stopId: string) => void;
  currency: CurrencyCode;
}

export function ItineraryTab({
  trip,
  activeDayIndex,
  onSelectDay,
  onAddDay,
  onOpenAddStopModal,
  onQuickRefine,
  selectedStopId,
  onSelectStop,
  onToggleStopBooked,
  onMoveStop,
  onDeleteStop,
  currency,
}: ItineraryTabProps) {
  const [refineInput, setRefineInput] = useState("");
  const currentDay = trip.days[activeDayIndex] ?? trip.days[0];
  const stops: StopItem[] = currentDay?.stops ?? [];

  function submitRefine() {
    const trimmed = refineInput.trim();
    if (!trimmed) return;
    onQuickRefine(trimmed);
    setRefineInput("");
  }

  return (
    <div className="space-y-5">
      {/* Day Selector & Actions */}
      <div className="tb-day-bar">
        <div className="tb-day-pills">
          {trip.days.map((d, idx) => (
            <button
              key={d.day}
              type="button"
              onClick={() => onSelectDay(idx)}
              className={`tb-day-pill ${idx === activeDayIndex ? "is-active" : ""}`}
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
          + Add Custom Stop
        </button>
      </div>

      {/* Trip Buddy Quick Refine */}
      <div className="card-tactile tb-refine-card">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-accent">
            <SparkleIcon className="w-4 h-4" />
            <span>Trip Buddy Quick Refine:</span>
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
          onSubmit={(e) => {
            e.preventDefault();
            submitRefine();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={refineInput}
            onChange={(e) => setRefineInput(e.target.value)}
            placeholder={`Ask Trip Buddy to tweak Day ${currentDay?.day ?? 1} (e.g., Add a boutique coffee shop)...`}
            className="input-tactile flex-1 rounded-xl px-3.5 py-2 text-xs sm:text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-subtle border border-warm text-xs font-bold text-primary hover:border-strong transition shrink-0"
          >
            Refine
          </button>
        </form>
      </div>

      {/* Stops List + Interactive Route Map */}
      <div className="tb-itinerary-grid">
        <div className="space-y-3">
          {stops.length === 0 ? (
            <div className="card-tactile rounded-2xl p-6 text-center text-sm text-secondary">
              No stops scheduled for Day {currentDay?.day}. Use <strong>+ Add Custom Stop</strong> or Quick Refine above.
            </div>
          ) : (
            stops.map((stop, idx) => {
              const isSelected = (selectedStopId || stops[0]?.id) === stop.id;
              return (
                <div
                  key={stop.id}
                  onClick={() => onSelectStop(stop.id)}
                  className={`card-tactile tb-stop-card ${isSelected ? "is-selected" : ""}`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className={`tb-stop-num font-mono-num ${isSelected ? "is-selected" : ""}`}>
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono-num font-bold text-accent">{stop.time}</span>
                        <span className="px-2 py-0.5 rounded-full bg-subtle text-secondary font-semibold text-11">
                          {stop.category}
                        </span>
                        <span className="text-muted">{stop.neighborhood}</span>
                      </div>
                      <h3 className="font-bold text-sm sm:text-base text-primary mt-1 mb-0">
                        {stop.title}
                      </h3>
                      <p className="text-xs text-secondary mt-1 mb-0">
                        💡 {stop.tip}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span className="font-mono-num font-bold text-xs sm:text-sm text-primary">
                      {formatMoney(stop.costInr, currency)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleStopBooked(activeDayIndex, stop.id);
                      }}
                      className={`tb-booked-pill ${stop.booked ? "is-booked" : ""}`}
                    >
                      {stop.booked ? "✓ Booked" : "Pending"}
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
              );
            })
          )}
        </div>

        <InteractiveRouteMap
          dayNumber={currentDay?.day ?? 1}
          destination={trip.destination}
          stops={stops}
          selectedStopId={selectedStopId || stops[0]?.id || ""}
          onSelectStop={onSelectStop}
          currency={currency}
        />
      </div>
    </div>
  );
}
