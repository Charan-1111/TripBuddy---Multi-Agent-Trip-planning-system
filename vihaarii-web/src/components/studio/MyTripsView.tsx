"use client";

import type { CurrencyCode, Trip, TripsFilter } from "./types";
import { computeTripTotals, formatMoney } from "./data";
import { formatCurrencyAmount } from "../../utils/travelIntent";
import { DestinationBannerSvg } from "./Artwork";

interface MyTripsViewProps {
  trips: Trip[];
  filter: TripsFilter;
  onFilterChange: (f: TripsFilter) => void;
  currency: CurrencyCode;
  onOpenTrip: (tripId: string) => void;
  onCloneTrip: (tripId: string) => void;
  onWriteReview: (destination: string) => void;
}

export function MyTripsView({
  trips,
  filter,
  onFilterChange,
  currency,
  onOpenTrip,
  onCloneTrip,
  onWriteReview,
}: MyTripsViewProps) {
  const upcomingCount = trips.filter((t) => t.status === "upcoming").length;
  const pastCount = trips.filter((t) => t.status === "past").length;

  const filtered = trips.filter((t) =>
    filter === "all" ? true : t.status === filter,
  );

  return (
    <div className="tb-container py-8 space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="tb-eyebrow text-accent">Travel Passport</p>
          <h1 className="tb-h1-page">My Trips</h1>
        </div>
        <div className="tb-filter-pills no-scrollbar self-start">
          <button
            type="button"
            onClick={() => onFilterChange("all")}
            className={`px-4 py-2 rounded-xl text-xs font-bold border-0 transition ${
              filter === "all"
                ? "bg-surface text-primary shadow-xs"
                : "bg-transparent text-secondary hover:text-primary"
            }`}
          >
            All Trips ({trips.length})
          </button>
          <button
            type="button"
            onClick={() => onFilterChange("upcoming")}
            className={`px-4 py-2 rounded-xl text-xs font-bold border-0 transition ${
              filter === "upcoming"
                ? "bg-surface text-primary shadow-xs"
                : "bg-transparent text-secondary hover:text-primary"
            }`}
          >
            Upcoming ({upcomingCount})
          </button>
          <button
            type="button"
            onClick={() => onFilterChange("past")}
            className={`px-4 py-2 rounded-xl text-xs font-bold border-0 transition ${
              filter === "past"
                ? "bg-surface text-primary shadow-xs"
                : "bg-transparent text-secondary hover:text-primary"
            }`}
          >
            Past Trips ({pastCount})
          </button>
        </div>
      </div>

      <div className="tb-two-col">
        {filtered.map((trip) => {
          const totals = computeTripTotals(trip);
          return (
            <article
              key={trip.id}
              className="card-tactile card-hover-lift rounded-3xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative overflow-hidden art-zoom" style={{ height: 160 }}>
                  <DestinationBannerSvg variant={trip.artwork} />
                  <div className="tb-trip-card-scrim" />
                  <span
                    className={`tb-status-pill font-mono-num ${
                      trip.status === "past" ? "is-past" : "is-upcoming"
                    }`}
                  >
                    {trip.status}
                  </span>
                  {trip.status === "past" && (
                    <span className="tb-passport-badge passport-stamp stamp-slam font-mono-num">
                      {trip.completedBadge ?? "COMPLETED"}
                    </span>
                  )}
                  <div className="tb-trip-card-title-wrap">
                    <div className="text-xs font-mono-num opacity-85">
                      {trip.dateRange}
                    </div>
                    <h3 className="font-serif-display font-bold text-2xl m-0">
                      {trip.title}
                    </h3>
                  </div>
                </div>
                <div className="p-5 flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-secondary font-medium">
                    {trip.days.length > 0
                      ? `${trip.days.length} Days`
                      : "Research Draft"}{" "}
                    · {trip.squad.length}{" "}
                    {trip.squad.length === 1 ? "Traveler" : "Travelers"}
                  </span>
                  <span className="font-mono-num font-bold text-primary">
                    {trip.apiEstimatedTotal !== undefined &&
                    trip.apiEstimatedTotal !== null
                      ? formatCurrencyAmount(
                          trip.apiEstimatedTotal,
                          trip.itineraryCurrency ?? currency,
                        )
                      : trip.budgetAssessment === undefined && (totals.hasFlightTotal || totals.hasStayTotal)
                        ? formatMoney(totals.grandTotalInr, currency)
                        : "Cost estimate N/A"}
                  </span>
                </div>
              </div>

              <div className="px-5 pb-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onOpenTrip(trip.id)}
                  className="flex-1 py-2.5 px-4 rounded-xl btn-primary text-xs"
                >
                  Open in Trip Studio
                </button>
                <button
                  type="button"
                  onClick={() => onCloneTrip(trip.id)}
                  className="px-4 py-2.5 rounded-xl bg-subtle border border-warm text-xs font-bold text-primary hover:border-strong transition"
                >
                  Clone Trip
                </button>
                {trip.status === "past" && (
                  <button
                    type="button"
                    onClick={() => onWriteReview(trip.locationLabel)}
                    className="px-4 py-2.5 rounded-xl bg-teal-soft border border-warm text-xs font-bold transition"
                  >
                    Write Review
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
