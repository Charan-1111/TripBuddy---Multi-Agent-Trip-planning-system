"use client";

import type { PlanningStatus as PlanningStatusType } from "./types";

interface PlanningStatusProps {
  status: PlanningStatusType;
  elapsedSeconds: number;
  hasExistingTrip: boolean;
  onCancel: () => void;
}

export function PlanningStatus({
  status,
  elapsedSeconds,
  hasExistingTrip,
  onCancel,
}: PlanningStatusProps) {
  if (status === "idle") return null;

  const isLoading = status === "submitting" || status === "updating";
  const label =
    status === "updating"
      ? "Updating your travel plan..."
      : status === "submitting"
        ? elapsedSeconds > 2.5
          ? "Planning your journey..."
          : "Understanding your trip..."
        : status === "awaiting_clarification"
          ? "Awaiting a few details to continue"
          : status === "completed"
            ? hasExistingTrip
              ? "Itinerary ready"
              : "Travel plan ready"
            : "Unable to complete request";

  const toneClass = isLoading
    ? "tb-planning-pill is-loading"
    : status === "awaiting_clarification"
      ? "tb-planning-pill is-clarifying"
      : status === "completed"
        ? "tb-planning-pill is-complete"
        : "tb-planning-pill is-error";

  return (
    <div className="tb-planning-bar" role="status" aria-live="polite">
      <div className={toneClass}>
        <span className="tb-planning-dot" aria-hidden="true" />
        <span>{label}</span>
        {isLoading && elapsedSeconds > 0 && (
          <span className="font-mono-num opacity-80">
            ({elapsedSeconds.toFixed(1)}s)
          </span>
        )}
      </div>

      {isLoading && (
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1 rounded-xl bg-subtle border border-warm hover:border-strong text-11 font-bold text-primary transition"
        >
          Cancel
        </button>
      )}
    </div>
  );
}
