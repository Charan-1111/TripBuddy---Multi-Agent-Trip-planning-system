"use client";

import type { CurrencyCode, Trip } from "./types";
import {
  computeTripTotals,
  formatMoney,
  getSelectedFlight,
  getSelectedStay,
} from "./data";
import {
  formatFlightTimestamp,
  parseFlightStatusResults,
  parseHotelSearchResults,
} from "../../utils/travelResponse";
import { DestinationBannerSvg, PlaneIcon } from "./Artwork";

interface FlightsStaysTabProps {
  trip: Trip;
  currency: CurrencyCode;
  onOpenFlightDrawer: () => void;
  onOpenStayDrawer: () => void;
  onSelectStay: (stayId: string) => void;
  onPhase2Notice: (label: string) => void;
}

export function FlightsStaysTab({
  trip,
  currency,
  onOpenFlightDrawer,
  onOpenStayDrawer,
  onSelectStay,
  onPhase2Notice,
}: FlightsStaysTabProps) {
  const flight = getSelectedFlight(trip);
  const stay = getSelectedStay(trip);
  const totals = computeTripTotals(trip);

  const parsedFlightFeed =
    !flight && trip.flightResultsText
      ? parseFlightStatusResults(trip.flightResultsText)
      : { heading: null, flights: [] };

  const parsedHotelFeed =
    !stay && trip.hotelResultsText
      ? parseHotelSearchResults(trip.hotelResultsText)
      : [];

  return (
    <div className="space-y-6">
      {/* Live Backend Flight Status Section */}
      {!flight && (
        <section className="space-y-4">
          <div className="card-tactile rounded-2xl p-4 sm:p-5 tb-flight-intel flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent">
                <PlaneIcon className="w-4 h-4" />
                <span>
                  {parsedFlightFeed.heading ?? "Flight Status Research"}
                </span>
              </span>
              <p className="text-xs text-secondary m-0 mt-1">
                Live flight status lookup only — ticket fares and future
                date-specific seat availability are unverified.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-amber-soft text-amber text-10 font-mono-num font-bold shrink-0">
              Unverified · Status Only
            </span>
          </div>

          {parsedFlightFeed.flights.length > 0 ? (
            <div className="tb-flights-stays-grid">
              {parsedFlightFeed.flights.map((f, idx) => {
                const depTime = formatFlightTimestamp(f.departure.scheduled);
                const arrTime = formatFlightTimestamp(f.arrival.scheduled);
                return (
                  <article
                    key={`${f.flightNumber}-${idx}`}
                    className="card-tactile rounded-3xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-10 h-10 rounded-xl bg-hero text-white flex items-center justify-center shrink-0"
                            aria-hidden="true"
                          >
                            <PlaneIcon className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-primary truncate">
                              {f.airline}
                            </div>
                            <div className="text-xs font-mono-num text-muted">
                              Flight {f.flightNumber}
                            </div>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-teal-soft text-11 font-mono-num font-bold uppercase shrink-0">
                          {f.status}
                        </span>
                      </div>

                      <div className="p-4 rounded-2xl bg-canvas border border-warm flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-mono-num font-bold text-xl text-primary">
                            {f.departure.iata}
                          </div>
                          <div className="font-mono-num text-xs font-bold text-primary mt-0.5">
                            {depTime.timeLabel}
                          </div>
                          {depTime.dateLabel && (
                            <div className="font-mono-num text-10 text-muted">
                              {depTime.dateLabel}
                            </div>
                          )}
                        </div>

                        <div className="flex-1 flex flex-col items-center text-center px-2">
                          <div className="text-10 font-mono-num text-muted uppercase">
                            Scheduled Status
                          </div>
                          <div className="w-full flex items-center gap-1 my-1">
                            <div className="flex-1 border-t border-dashed border-strong" />
                            <span className="text-accent flex items-center">
                              <PlaneIcon className="w-3.5 h-3.5" />
                            </span>
                            <div className="flex-1 border-t border-dashed border-strong" />
                          </div>
                          <div className="text-10 text-muted">
                            Fares not included
                          </div>
                        </div>

                        <div className="text-right min-w-0">
                          <div className="font-mono-num font-bold text-xl text-primary">
                            {f.arrival.iata}
                          </div>
                          <div className="font-mono-num text-xs font-bold text-primary mt-0.5">
                            {arrTime.timeLabel}
                          </div>
                          {arrTime.dateLabel && (
                            <div className="font-mono-num text-10 text-muted">
                              {arrTime.dateLabel}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="tb-flight-leg-grid text-11">
                        <div className="p-2.5 rounded-xl bg-subtle/55 border border-warm space-y-0.5">
                          <div className="font-bold text-primary truncate">
                            Dep: {f.departure.airport}
                          </div>
                          <div className="font-mono-num text-muted">
                            Terminal {f.departure.terminal} · Gate{" "}
                            {f.departure.gate} · Delay {f.departure.delay}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-subtle/55 border border-warm space-y-0.5">
                          <div className="font-bold text-primary truncate">
                            Arr: {f.arrival.airport}
                          </div>
                          <div className="font-mono-num text-muted">
                            Terminal {f.arrival.terminal} · Gate{" "}
                            {f.arrival.gate} · Delay {f.arrival.delay}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-dashed border-warm flex items-center justify-between text-11 text-muted">
                      <span>Status lookup only</span>
                      <span className="font-mono-num font-semibold text-amber">
                        Check airline for live fare
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="card-tactile rounded-2xl p-5">
              {trip.flightResultsText ? (
                <p className="text-xs sm:text-sm text-secondary m-0 tb-pre-line leading-relaxed">
                  {trip.flightResultsText}
                </p>
              ) : (
                <p className="text-xs sm:text-sm text-muted m-0">
                  No flight status or fare offers were returned by the backend
                  for this trip.
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {/* Live Backend Hotel Research Section */}
      {!stay && (
        <section className="space-y-4">
          <div className="card-tactile rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-teal">
                Hotel Research Results
              </span>
              <p className="text-xs text-secondary m-0 mt-1">
                Informational web results — live room inventory, availability,
                and nightly rates must be verified with a booking provider.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-amber-soft text-amber text-10 font-mono-num font-bold shrink-0">
              Informational · Unverified
            </span>
          </div>

          {parsedHotelFeed.length > 0 ? (
            <div className="tb-hotels-grid">
              {parsedHotelFeed.map((h) => (
                <article
                  key={`${h.index}-${h.title}`}
                  className="card-tactile rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-teal-soft text-10 font-mono-num font-bold">
                        Result #{h.index}
                      </span>
                      <span className="text-10 font-mono-num text-muted">
                        Rate unverified
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-primary m-0 leading-snug">
                      {h.title}
                    </h4>
                    {h.snippet && (
                      <p className="text-xs text-secondary m-0 leading-relaxed">
                        {h.snippet}
                      </p>
                    )}
                  </div>

                  <div className="pt-2.5 border-t border-warm flex items-center justify-between text-xs">
                    {h.url ? (
                      <a
                        href={h.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-accent hover:underline"
                      >
                        Open Guide / Source ↗
                      </a>
                    ) : (
                      <span className="text-muted">No external link</span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="card-tactile rounded-2xl p-5">
              {trip.hotelResultsText ? (
                <p className="text-xs sm:text-sm text-secondary m-0 tb-pre-line leading-relaxed">
                  {trip.hotelResultsText}
                </p>
              ) : (
                <p className="text-xs sm:text-sm text-muted m-0">
                  No hotel suggestions were returned by the backend for this
                  trip.
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {/* Demo / Sample Interactive Cards (shown only for explicit sample/demo trips) */}
      {(flight || stay) && (
        <div className="tb-flights-stays-grid">
          {flight && (
            <article className="card-tactile rounded-3xl p-5 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-hero text-white font-mono-num font-bold text-xs flex items-center justify-center shrink-0">
                      {flight.code}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-primary">
                        {flight.airline}
                      </div>
                      <div className="text-xs text-muted">
                        {flight.flightNumber} · {flight.baggage}
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-teal-soft text-xs font-bold">
                    {trip.isSample ? "Sample Estimate" : flight.badge}
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-canvas border border-warm flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono-num font-bold text-xl text-primary">
                      {flight.depCode}
                    </div>
                    <div className="font-mono-num text-xs text-muted">
                      {flight.depTime}
                    </div>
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
                    <div className="font-mono-num text-xs text-muted">
                      {flight.arrTime}
                    </div>
                  </div>
                </div>

                <div className="px-3.5 py-2.5 rounded-xl bg-subtle/55 border border-warm flex items-center justify-between text-xs">
                  <span className="font-mono-num font-bold uppercase text-muted">
                    Return
                  </span>
                  <span className="font-mono-num font-semibold text-primary">
                    {flight.returnSummary}
                  </span>
                </div>
              </div>

              <div className="tb-boarding-divider">
                <span className="ticket-notch tb-notch-left" aria-hidden="true" />
                <span className="ticket-notch tb-notch-right" aria-hidden="true" />

                <div>
                  <div className="text-11 text-muted">
                    Estimated · {totals.travelers}p
                  </div>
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
          )}

          {stay && (
            <article className="card-tactile rounded-3xl overflow-hidden flex flex-col justify-between">
              <div>
                <div className="relative overflow-hidden" style={{ height: 150 }}>
                  <DestinationBannerSvg variant={trip.artwork} />
                  <div className="tb-trip-card-scrim" />
                  {stay.rating !== null && (
                    <span className="tb-stay-rating font-mono-num">
                      ★ {stay.rating.toFixed(1)}
                    </span>
                  )}
                  <div className="tb-trip-card-title-wrap">
                    <div className="text-xs opacity-85">
                      {stay.neighborhood}
                    </div>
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
                  {stay.url && (
                    <a
                      href={stay.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-xs font-bold text-accent hover:underline"
                    >
                      Open Hotel Source Guide ↗
                    </a>
                  )}
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-warm flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-11 text-muted">Estimated Stay</div>
                  <div className="font-mono-num font-bold text-base text-primary">
                    {stay.pricePerNightInr !== null
                      ? formatMoney(totals.stayTotalInr, currency)
                      : "Price unavailable"}{" "}
                    {stay.pricePerNightInr !== null && (
                      <span className="text-xs font-normal text-muted">
                        ({formatMoney(stay.pricePerNightInr, currency)}/nt)
                      </span>
                    )}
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
          )}
        </div>
      )}

      {trip.stayOptions.length > 1 && (
        <div className="space-y-3">
          <h3 className="font-serif-display font-bold text-xl m-0">
            All Curated Hotel Suggestions ({trip.stayOptions.length})
          </h3>
          <div className="tb-hotels-grid">
            {trip.stayOptions.map((h) => {
              const selected = h.id === trip.selectedStayId;
              return (
                <div
                  key={h.id}
                  className={`card-tactile rounded-2xl p-4 flex flex-col justify-between gap-3 tb-hotel-card ${
                    selected ? "is-selected" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm text-primary">
                          {h.name}
                        </div>
                        <div className="text-11 text-muted">
                          {h.neighborhood}
                        </div>
                      </div>
                      {h.pricePerNightInr !== null && (
                        <span className="font-mono-num font-bold text-sm text-accent shrink-0">
                          {formatMoney(h.pricePerNightInr, currency)}/nt
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {h.amenities.slice(0, 3).map((a) => (
                        <span key={a} className="tb-tag-pill text-10">
                          {a}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-warm">
                    {h.url ? (
                      <a
                        href={h.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-11 font-bold text-teal hover:underline"
                      >
                        Source ↗
                      </a>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectStay(h.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                        selected
                          ? "btn-primary"
                          : "bg-subtle border border-warm text-primary hover:border-strong"
                      }`}
                    >
                      {selected ? "✓ Selected" : "Select Stay"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Multi-Modal Transport Roadmap */}
      <div className="card-tactile rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-bold text-primary">
          Multimodal Transit Support
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-teal-soft text-xs font-bold">
            ✈️ Flights · Research Active
          </span>
          {[
            { icon: "🚆", label: "Trains" },
            { icon: "🚌", label: "Buses" },
            { icon: "🚕", label: "Intercity Cabs" },
          ].map((mode) => (
            <button
              key={mode.label}
              type="button"
              onClick={() => onPhase2Notice(mode.label)}
              className="px-3 py-1.5 rounded-xl bg-subtle border border-warm text-xs font-semibold text-secondary hover:text-primary transition"
            >
              {mode.icon} {mode.label} · Phase 2
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
