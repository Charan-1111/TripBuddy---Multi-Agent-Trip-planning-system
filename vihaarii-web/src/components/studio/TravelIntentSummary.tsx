"use client";

import { useState, useSyncExternalStore } from "react";
import type {
  CabinClass,
  TravelIntent,
  TravelStyle,
  TripType,
} from "./types";
import {
  computeNightsAndDays,
  computeRemainingBudget,
  formatCurrencyAmount,
  formatDateOnly,
  formatMissingFieldLabel,
  formatTravelerCounts,
  getEmptyDateSnapshot,
  getTodayIsoDate,
  subscribeNoop,
} from "../../utils/travelIntent";

interface TravelIntentSummaryProps {
  intent: TravelIntent | null;
  missingFields: string[];
  estimatedTotalCost?: number | string | null;
  itineraryCurrency?: string | null;
  isBusy: boolean;
  onModifyField: (
    field: string,
    value: string,
    currency?: string | null,
  ) => void;
  defaultExpanded?: boolean;
  compactWhenCollapsed?: boolean;
}

type EditableField =
  | "origin"
  | "destination"
  | "departure_date"
  | "return_date"
  | "trip_type"
  | "adults"
  | "total_budget"
  | "cabin_class"
  | "travel_style"
  | "flight_budget"
  | "hotel_budget"
  | null;

export function TravelIntentSummary({
  intent,
  missingFields,
  estimatedTotalCost,
  itineraryCurrency,
  isBusy,
  onModifyField,
  defaultExpanded = true,
  compactWhenCollapsed = false,
}: TravelIntentSummaryProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [editingField, setEditingField] = useState<EditableField>(null);
  const [draftValue, setDraftValue] = useState("");
  const [draftCurrency, setDraftCurrency] = useState("INR");
  const today = useSyncExternalStore(
    subscribeNoop,
    getTodayIsoDate,
    getEmptyDateSnapshot,
  );

  if (!intent && missingFields.length === 0) {
    return null;
  }

  const depFormatted = formatDateOnly(intent?.departure_date);
  const retFormatted = formatDateOnly(intent?.return_date);
  const duration = computeNightsAndDays(
    intent?.departure_date,
    intent?.return_date,
  );
  const travelersText = intent ? formatTravelerCounts(intent) : null;
  const totalBudgetText = formatCurrencyAmount(
    intent?.total_budget,
    intent?.currency,
  );
  const flightBudgetText = formatCurrencyAmount(
    intent?.flight_budget,
    intent?.currency,
  );
  const hotelBudgetText = formatCurrencyAmount(
    intent?.hotel_budget,
    intent?.currency,
  );
  const budgetComparison = computeRemainingBudget(
    intent,
    estimatedTotalCost,
    itineraryCurrency,
  );

  function startEdit(field: EditableField, initial: string) {
    setEditingField(field);
    setDraftValue(initial);
    setDraftCurrency(intent?.currency ?? "INR");
  }

  function submitEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingField || !draftValue.trim() || isBusy) return;
    const needsCurrency =
      editingField === "total_budget" ||
      editingField === "flight_budget" ||
      editingField === "hotel_budget";
    onModifyField(
      editingField,
      draftValue.trim(),
      needsCurrency ? draftCurrency : undefined,
    );
    setEditingField(null);
  }

  const routeLabel =
    intent?.origin && intent?.destination
      ? `${intent.origin} → ${intent.destination}`
      : intent?.destination
        ? `To ${intent.destination}`
        : intent?.origin
          ? `From ${intent.origin}`
          : "Destination pending";

  const compactChips: string[] = [];
  if (depFormatted && retFormatted) {
    compactChips.push(`${depFormatted} – ${retFormatted}`);
  } else if (depFormatted) {
    compactChips.push(`Depart ${depFormatted}`);
  }
  if (duration) compactChips.push(`${duration.nights} nights`);
  if (travelersText) compactChips.push(travelersText);
  if (intent?.trip_type) {
    compactChips.push(
      intent.trip_type === "ROUND_TRIP" ? "Round trip" : "One way",
    );
  }
  if (totalBudgetText) compactChips.push(totalBudgetText);

  return (
    <aside
      className="card-tactile rounded-2xl p-4 space-y-3 tb-intent-summary"
      aria-label="Extracted travel requirements"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-10 font-mono-num uppercase font-bold text-teal">
            Extracted Trip Requirements
          </div>
          <div className="tb-summary-compact-row mt-1">
            <h3 className="font-serif-display font-bold text-lg text-primary m-0">
              {routeLabel}
            </h3>
            {!expanded && compactChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {compactChips.map((chip, idx) => (
                  <span key={`${idx}-${chip}`} className="tb-tag-pill font-mono-num">
                    {chip}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className={`px-3 py-1.5 rounded-xl bg-subtle border border-warm hover:border-strong text-11 font-bold text-primary transition shrink-0 ${
            compactWhenCollapsed ? "" : "tb-summary-toggle"
          }`}
          aria-expanded={expanded}
        >
          {expanded ? "Collapse ▴" : "View & Edit Details ▾"}
        </button>
      </div>

      <div
        className={`space-y-3 ${
          expanded
            ? ""
            : compactWhenCollapsed
              ? "hidden"
              : "tb-summary-collapsed"
        }`}
      >
        {/* Missing Fields Warning Chips */}
        {missingFields.length > 0 && (
          <div className="p-2.5 rounded-xl bg-amber-soft border border-warm space-y-1.5">
            <div className="text-10 font-mono-num font-bold uppercase text-amber">
              Needs Clarification
            </div>
            <div className="flex flex-wrap gap-1.5">
              {missingFields.map((f) => (
                <span
                  key={f}
                  className="px-2 py-0.5 rounded-full bg-surface border border-warm text-11 font-semibold text-primary"
                >
                  {formatMissingFieldLabel(f)}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Key-Value Summary Rows with Inline Edit */}
        <dl className="tb-intent-grid">
          <div className="tb-intent-row">
            <dt>Departure</dt>
            <dd>
              <span>{intent?.origin ?? "Not specified"}</span>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => startEdit("origin", intent?.origin ?? "")}
                className="tb-edit-chip"
                aria-label="Edit departure city"
              >
                Edit
              </button>
            </dd>
          </div>

          <div className="tb-intent-row">
            <dt>Destination</dt>
            <dd>
              <span>{intent?.destination ?? "Not specified"}</span>
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  startEdit("destination", intent?.destination ?? "")
                }
                className="tb-edit-chip"
                aria-label="Edit destination"
              >
                Edit
              </button>
            </dd>
          </div>

          <div className="tb-intent-row">
            <dt>Requested Dates</dt>
            <dd>
              <span>
                {depFormatted && retFormatted
                  ? `${depFormatted} – ${retFormatted}`
                  : depFormatted
                    ? `Depart ${depFormatted}`
                    : "Not specified"}
              </span>
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  startEdit("departure_date", intent?.departure_date ?? "")
                }
                className="tb-edit-chip"
                aria-label="Edit departure date"
              >
                Edit
              </button>
            </dd>
          </div>

          {duration && (
            <div className="tb-intent-row">
              <dt>Duration</dt>
              <dd>
                <span className="font-mono-num">
                  {duration.nights}{" "}
                  {duration.nights === 1 ? "night" : "nights"} ({duration.days}{" "}
                  {duration.days === 1 ? "day" : "days"})
                </span>
              </dd>
            </div>
          )}

          <div className="tb-intent-row">
            <dt>Trip Type</dt>
            <dd>
              <span>
                {intent?.trip_type === "ROUND_TRIP"
                  ? "Round trip"
                  : intent?.trip_type === "ONE_WAY"
                    ? "One way"
                    : "Not specified"}
              </span>
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  startEdit("trip_type", intent?.trip_type ?? "ROUND_TRIP")
                }
                className="tb-edit-chip"
                aria-label="Edit trip type"
              >
                Edit
              </button>
            </dd>
          </div>

          <div className="tb-intent-row">
            <dt>Travelers</dt>
            <dd>
              <span>{travelersText ?? "Not specified"}</span>
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  startEdit(
                    "adults",
                    intent?.adults ? String(intent.adults) : "2",
                  )
                }
                className="tb-edit-chip"
                aria-label="Edit adults count"
              >
                Edit
              </button>
            </dd>
          </div>

          <div className="tb-intent-row">
            <dt>{intent?.total_budget_scope === "PER_PERSON" ? "Budget per person" : "Total Budget"}</dt>
            <dd>
              <span className="font-mono-num">
                {totalBudgetText ?? "Not specified"}
              </span>
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  startEdit(
                    "total_budget",
                    intent?.total_budget ? String(intent.total_budget) : "",
                  )
                }
                className="tb-edit-chip"
                aria-label="Edit total budget"
              >
                Edit
              </button>
            </dd>
          </div>

          {intent?.cabin_class && (
            <div className="tb-intent-row">
              <dt>Cabin Class</dt>
              <dd>
                <span>{intent.cabin_class.replace(/_/g, " ")}</span>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => startEdit("cabin_class", intent.cabin_class!)}
                  className="tb-edit-chip"
                  aria-label="Edit cabin class"
                >
                  Edit
                </button>
              </dd>
            </div>
          )}

          {intent?.travel_style && (
            <div className="tb-intent-row">
              <dt>Travel Style</dt>
              <dd>
                <span>
                  {intent.travel_style}{" "}
                  {intent.travel_style === "STANDARD" && (
                    <span className="text-10 text-muted">(backend default)</span>
                  )}
                </span>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    startEdit("travel_style", intent.travel_style!)
                  }
                  className="tb-edit-chip"
                  aria-label="Edit travel style"
                >
                  Edit
                </button>
              </dd>
            </div>
          )}

          {intent?.non_stop !== null && intent?.non_stop !== undefined && (
            <div className="tb-intent-row">
              <dt>Flights</dt>
              <dd>
                <span>{intent.non_stop ? "Non-stop preferred" : "Stops okay"}</span>
              </dd>
            </div>
          )}

          {flightBudgetText && (
            <div className="tb-intent-row">
              <dt>Flight Limit</dt>
              <dd>
                <span className="font-mono-num">{flightBudgetText}</span>
              </dd>
            </div>
          )}

          {hotelBudgetText && (
            <div className="tb-intent-row">
              <dt>Hotel Limit</dt>
              <dd>
                <span className="font-mono-num">{hotelBudgetText}</span>
              </dd>
            </div>
          )}
        </dl>

        {/* Budget vs Estimated Cost Comparison (only when currencies match) */}
        {budgetComparison && (
          <div className="p-3 rounded-xl bg-canvas border border-warm space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted">Requested group budget</span>
              <strong className="font-mono-num text-primary">
                {formatCurrencyAmount(
                  budgetComparison.requested,
                  budgetComparison.currency,
                )}
              </strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Estimated trip cost</span>
              <strong className="font-mono-num text-primary">
                {formatCurrencyAmount(
                  budgetComparison.estimated,
                  budgetComparison.currency,
                )}
              </strong>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-warm">
              <span className="text-muted">
                {budgetComparison.remaining >= 0
                  ? "Estimated remaining"
                  : "Estimated over budget"}
              </span>
              <strong
                className={`font-mono-num ${
                  budgetComparison.remaining >= 0 ? "text-teal" : "text-accent"
                }`}
              >
                {formatCurrencyAmount(
                  Math.abs(budgetComparison.remaining),
                  budgetComparison.currency,
                )}
              </strong>
            </div>
          </div>
        )}

        {/* Inline Edit Form */}
        {editingField && (
          <form
            onSubmit={submitEdit}
            className="p-3 rounded-xl bg-subtle border border-warm space-y-2"
          >
            <div className="text-11 font-bold text-primary">
              Update {formatMissingFieldLabel(editingField)}
            </div>

            {editingField === "trip_type" ? (
              <select
                value={draftValue}
                onChange={(e) => setDraftValue(e.target.value as TripType)}
                className="input-tactile w-full rounded-xl px-3 py-2 text-xs"
              >
                <option value="ROUND_TRIP">Round trip</option>
                <option value="ONE_WAY">One way</option>
              </select>
            ) : editingField === "cabin_class" ? (
              <select
                value={draftValue}
                onChange={(e) => setDraftValue(e.target.value as CabinClass)}
                className="input-tactile w-full rounded-xl px-3 py-2 text-xs"
              >
                <option value="ECONOMY">Economy</option>
                <option value="PREMIUM_ECONOMY">Premium Economy</option>
                <option value="BUSINESS">Business</option>
                <option value="FIRST">First</option>
              </select>
            ) : editingField === "travel_style" ? (
              <select
                value={draftValue}
                onChange={(e) => setDraftValue(e.target.value as TravelStyle)}
                className="input-tactile w-full rounded-xl px-3 py-2 text-xs"
              >
                <option value="BUDGET">Budget</option>
                <option value="STANDARD">Standard</option>
                <option value="LUXURY">Luxury</option>
              </select>
            ) : editingField === "departure_date" ||
              editingField === "return_date" ? (
              <input
                type="date"
                min={today || undefined}
                value={draftValue}
                onChange={(e) => setDraftValue(e.target.value)}
                required
                className="input-tactile w-full rounded-xl px-3 py-2 text-xs font-mono-num"
              />
            ) : editingField === "adults" ? (
              <input
                type="number"
                min={1}
                max={20}
                value={draftValue}
                onChange={(e) => setDraftValue(e.target.value)}
                required
                className="input-tactile w-full rounded-xl px-3 py-2 text-xs font-mono-num"
              />
            ) : editingField === "total_budget" ||
              editingField === "flight_budget" ||
              editingField === "hotel_budget" ? (
              <div className="flex gap-2">
                <select
                  value={draftCurrency}
                  onChange={(e) => setDraftCurrency(e.target.value)}
                  className="input-tactile rounded-xl px-2.5 py-2 text-xs font-mono-num"
                >
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="JPY">JPY</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={draftValue}
                  onChange={(e) => setDraftValue(e.target.value)}
                  placeholder="Amount"
                  required
                  className="input-tactile flex-1 rounded-xl px-3 py-2 text-xs font-mono-num"
                />
              </div>
            ) : (
              <input
                type="text"
                value={draftValue}
                onChange={(e) => setDraftValue(e.target.value)}
                required
                className="input-tactile w-full rounded-xl px-3 py-2 text-xs"
              />
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingField(null)}
                className="px-3 py-1.5 rounded-lg bg-surface border border-warm text-11 font-bold text-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isBusy}
                className="btn-primary px-3 py-1.5 rounded-lg text-11"
              >
                Apply Change
              </button>
            </div>
          </form>
        )}
      </div>
    </aside>
  );
}
