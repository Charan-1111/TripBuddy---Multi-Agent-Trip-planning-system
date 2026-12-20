"use client";

import type { Trip } from "./types";
import { SafeMarkdown } from "./SafeMarkdown";

interface BriefTabProps {
  trip: Trip;
  onCopyMarkdown: (markdown: string) => void;
}

export function BriefTab({ trip, onCopyMarkdown }: BriefTabProps) {
  const markdown = trip.rawAnswer ?? "";

  return (
    <div className="card-tactile rounded-3xl p-5 sm:p-8 space-y-5">
      <div className="tb-brief-header">
        <div>
          <span className="tb-eyebrow text-teal">
            Multi-Agent Travel Dossier
          </span>
          <h2 className="font-serif-display text-2xl font-bold text-primary m-0 mt-1">
            {trip.title} — Full AI Brief
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {markdown && (
            <button
              type="button"
              onClick={() => onCopyMarkdown(markdown)}
              className="px-3.5 py-2 rounded-xl bg-subtle border border-warm hover:border-strong text-xs font-bold text-primary transition"
            >
              Copy Markdown
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary px-4 py-2 rounded-xl text-xs"
          >
            Print / Export Brief
          </button>
        </div>
      </div>

      <div className="md-brief">
        <SafeMarkdown
          markdown={markdown}
          emptyFallback={
            <p className="text-muted">
              No full AI brief available for this trip yet. Generate a trip via
              TripBuddy AI or load the sample 7-Day Delhi response to view the
              complete multi-agent dossier.
            </p>
          }
        />
      </div>
    </div>
  );
}
