"use client";

import type { CurrencyCode, Trip } from "./types";
import {
  computeTripTotals,
  formatMoney,
  getSelectedFlight,
  getSelectedStay,
} from "./data";
import { DestinationBannerSvg, PlaneIcon } from "./Artwork";

interface FlightsStaysTabProps {
  trip: Trip;
  currency: CurrencyCode;
  onOpenFlightDrawer: () => void;
  onOpenStayDrawer: () => void;
  onPhase2Notice: (label: string) => void;
}

export function FlightsStaysTab({
  trip,
  currency,
  onOpenFlightDrawer,
  onOpenStayDrawer,
  onPhase2Notice,
}: FlightsStaysTabProps) {
  const flight = getSelectedFlight(trip);
  const stay = getSelectedStay(trip);
  const totals = computeTripTotals(trip);

  return (
    <div className="space-y-6">
      <div className="tb-flights-stays-grid">
        {/* Flight Boarding-Pass Card */}
        <article className="card-tactile rounded-3xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-hero text-white font-mono-num font-bold text-xs flex items-center justify-center shrink-0">
                  {flight.code}
                </div>
                <div>
                  <div className="font-bold text-sm text-primary">{flight.airline}</div>
                  <div className="text-xs text-muted">
                    {flight.flightNumber} · {flight.baggage}
                  </div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-teal-soft text-xs font-bold">
                {flight.badge}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-canvas border border-warm flex items-center justify-between gap-3">
              <div>
                <div className="font-mono-num font-bold text-xl text-primary">
                  {flight.depCode}
                </div>
                <div className="font-mono-num text-xs text-muted">{flight.depTime}</div>
              </div>

              <div className="flex-1 flex flex-col items-center text-center px-2">
                <div className="text-11 font-mono-num font-bold text-accent">
                  {flight.duration}
                </div>
                <div className="w-full flex items-center gap-1 my-1">
                  <div className="flex-1 border-t border-dashed border-strong" />
                  <span className="text-accent flex items-center">
                    <PlaneIcon className="w-3.5 h-3.5" />
                  </span>
                  <div className="flex-1 border-t border-dashed border-strong" />
                </div>
                <div className="text-11 text-muted">{flight.stopsLabel}</div>
              </div>

              <div className="text-right">
                <div className="font-mono-num font-bold text-xl text-primary">
                  {flight.arrCode}
                </div>
                <div className="font-mono-num text-xs text-muted">{flight.arrTime}</div>
              </div>
            </div>

            <div className="px-3.5 py-2.5 rounded-xl bg-subtle/55 border border-warm flex items-center justify-between text-xs">
              <span className="font-mono-num font-bold uppercase text-muted">Return</span>
              <span className="font-mono-num font-semibold text-primary">
                {flight.returnSummary}
              </span>
            </div>
          </div>

          <div className="tb-boarding-divider">
            <span className="ticket-notch tb-notch-left" aria-hidden="true" />
            <span className="ticket-notch tb-notch-right" aria-hidden="true" />

            <div>
              <div className="text-11 text-muted">Round-trip · {totals.travelers}p</div>
              <div className="font-mono-num font-bold text-base text-primary">
                {formatMoney(totals.flightTotalInr, currency)}{" "}
                <span className="text-xs font-normal text-muted">
                  ({formatMoney(flight.pricePerPersonInr, currency)}/p)
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenFlightDrawer}
              className="btn-primary px-4 py-2 rounded-xl text-xs"
            >
              Compare &amp; Swap Flight
            </button>
          </div>
        </article>

        {/* Boutique Stay Card */}
        <article className="card-tactile rounded-3xl overflow-hidden flex flex-col justify-between">
          <div>
            <div className="relative overflow-hidden" style={{ height: 150 }}>
              <DestinationBannerSvg variant={trip.artwork} />
              <div className="tb-trip-card-scrim" />
              <span className="tb-stay-rating font-mono-num">
                ★ {stay.rating}
              </span>
              <div className="tb-trip-card-title-wrap">
                <div className="text-xs opacity-85">{stay.neighborhood}</div>
                <h3 className="font-serif-display font-bold text-xl m-0">
                  {stay.name}
                </h3>
              </div>
            </div>

            <div className="p-5 space-y-3">
              <div className="text-xs sm:text-sm font-medium text-secondary">
                {stay.roomType} · {totals.nights} nights · {totals.rooms}{" "}
                {totals.rooms === 1 ? "room" : "rooms"}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {stay.amenities.map((am) => (
                  <span key={am} className="tb-tag-pill">
                    {am}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="px-5 pb-5 pt-3 border-t border-warm flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-11 text-muted">Stay Total</div>
              <div className="font-mono-num font-bold text-base text-primary">
                {formatMoney(totals.stayTotalInr, currency)}{" "}
                <span className="text-xs font-normal text-muted">
                  ({formatMoney(stay.pricePerNightInr, currency)}/nt)
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenStayDrawer}
              className="btn-primary px-4 py-2 rounded-xl text-xs"
            >
              Compare &amp; Swap Stay
            </button>
          </div>
        </article>
      </div>

      {/* Multi-Modal Transport Roadmap */}
      <div className="card-tactile rounded-2xl p-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-bold text-muted mr-1">
          Multi-Modal Transport Roadmap:
        </span>
        <span className="px-3.5 py-1.5 rounded-full btn-primary text-xs">
          Flights · Live
        </span>
        {["Trains", "Intercity Buses", "Local Cabs & Rentals"].map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => onPhase2Notice(mode)}
            className="px-3.5 py-1.5 rounded-full bg-subtle border border-warm text-xs font-semibold text-secondary hover:text-primary transition flex items-center gap-1.5"
          >
            <span>{mode}</span>
            <span className="text-10 font-mono-num px-1.5 py-0.5 rounded-full bg-surface text-muted">
              Phase 2
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
