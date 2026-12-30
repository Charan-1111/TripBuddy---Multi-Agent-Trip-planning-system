"use client";

import { useSyncExternalStore, type RefObject } from "react";
import type { CabinClass, TravelStyle, TripType } from "./types";
import {
  formatMissingFieldLabel,
  getEmptyDateSnapshot,
  getTodayIsoDate,
  subscribeNoop,
  type ClarificationFormValues,
} from "../../utils/travelIntent";

interface ClarificationFieldProps {
  field: string;
  values: ClarificationFormValues;
  minReturnDate?: string;
  disabled: boolean;
  inputRef?: RefObject<HTMLInputElement | HTMLSelectElement | null>;
  onChange: (patch: Partial<ClarificationFormValues>) => void;
}

const KNOWN_FIELDS = new Set([
  "origin",
  "destination",
  "departure_date",
  "return_date",
  "trip_type",
  "adults",
  "children",
  "infants",
  "total_budget",
  "currency",
  "cabin_class",
  "travel_style",
  "origin_airport",
  "destination_airport",
  "invalid_departure_date",
  "invalid_return_date",
  "conflicting_trip_type",
]);

export function ClarificationField({
  field,
  values,
  minReturnDate,
  disabled,
  inputRef,
  onChange,
}: ClarificationFieldProps) {
  const today = useSyncExternalStore(
    subscribeNoop,
    getTodayIsoDate,
    getEmptyDateSnapshot,
  );
  const fieldId = `clarify-${field}`;

  if (field === "origin") {
    return (
      <div className="tb-clarify-field">
        <label htmlFor={fieldId} className="tb-field-label">
          Departure city
        </label>
        <input
          id={fieldId}
          ref={inputRef as RefObject<HTMLInputElement | null>}
          type="text"
          disabled={disabled}
          value={values.origin ?? ""}
          onChange={(e) => onChange({ origin: e.target.value })}
          placeholder="e.g., Mumbai or London"
          className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
        />
      </div>
    );
  }

  if (field === "destination") {
    return (
      <div className="tb-clarify-field">
        <label htmlFor={fieldId} className="tb-field-label">
          Destination city
        </label>
        <input
          id={fieldId}
          ref={inputRef as RefObject<HTMLInputElement | null>}
          type="text"
          disabled={disabled}
          value={values.destination ?? ""}
          onChange={(e) => onChange({ destination: e.target.value })}
          placeholder="e.g., Tokyo or Paris"
          className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
        />
      </div>
    );
  }

  if (field === "departure_date" || field === "invalid_departure_date") {
    const val =
      field === "invalid_departure_date"
        ? (values.invalid_departure_date ?? "")
        : (values.departure_date ?? "");
    return (
      <div className="tb-clarify-field">
        <label htmlFor={fieldId} className="tb-field-label">
          {field === "invalid_departure_date"
            ? "Corrected departure date"
            : "Departure date"}
        </label>
        <input
          id={fieldId}
          ref={inputRef as RefObject<HTMLInputElement | null>}
          type="date"
          min={today || undefined}
          disabled={disabled}
          value={val}
          onChange={(e) =>
            onChange(
              field === "invalid_departure_date"
                ? { invalid_departure_date: e.target.value }
                : { departure_date: e.target.value },
            )
          }
          className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
        />
      </div>
    );
  }

  if (field === "return_date" || field === "invalid_return_date") {
    const val =
      field === "invalid_return_date"
        ? (values.invalid_return_date ?? "")
        : (values.return_date ?? "");
    return (
      <div className="tb-clarify-field">
        <label htmlFor={fieldId} className="tb-field-label">
          {field === "invalid_return_date"
            ? "Corrected return date"
            : "Return date"}
        </label>
        <input
          id={fieldId}
          ref={inputRef as RefObject<HTMLInputElement | null>}
          type="date"
          min={minReturnDate || today || undefined}
          disabled={disabled}
          value={val}
          onChange={(e) =>
            onChange(
              field === "invalid_return_date"
                ? { invalid_return_date: e.target.value }
                : { return_date: e.target.value },
            )
          }
          className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
        />
      </div>
    );
  }

  if (field === "trip_type" || field === "conflicting_trip_type") {
    const val =
      field === "conflicting_trip_type"
        ? (values.conflicting_trip_type ?? "")
        : (values.trip_type ?? "");
    const setType = (next: TripType) =>
      onChange(
        field === "conflicting_trip_type"
          ? { conflicting_trip_type: next }
          : { trip_type: next },
      );
    return (
      <div className="tb-clarify-field">
        <span className="tb-field-label">
          {field === "conflicting_trip_type"
            ? "Confirm trip type"
            : "Trip type"}
        </span>
        <div className="tb-mode-grid" role="group" aria-label="Trip type">
          <button
            type="button"
            disabled={disabled}
            onClick={() => setType("ROUND_TRIP")}
            className={`tb-mode-btn ${val === "ROUND_TRIP" ? "is-active" : ""}`}
          >
            Round trip
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => setType("ONE_WAY")}
            className={`tb-mode-btn ${val === "ONE_WAY" ? "is-active" : ""}`}
          >
            One way
          </button>
        </div>
      </div>
    );
  }

  if (field === "adults" || field === "children" || field === "infants") {
    const minVal = field === "adults" ? 1 : 0;
    const rawStr = values[field];
    const currentNum = rawStr !== undefined && rawStr !== "" ? Number(rawStr) : null;

    const adjust = (delta: number) => {
      const base = currentNum ?? (field === "adults" ? 1 : 0);
      const next = Math.max(minVal, Math.min(20, base + delta));
      onChange({ [field]: String(next) });
    };

    return (
      <div className="tb-clarify-field">
        <label htmlFor={fieldId} className="tb-field-label">
          {formatMissingFieldLabel(field)}
        </label>
        <div className="input-tactile tb-stepper">
          <button
            type="button"
            disabled={disabled || (currentNum !== null && currentNum <= minVal)}
            onClick={() => adjust(-1)}
            className="tb-stepper-btn"
            aria-label={`Decrease ${field}`}
          >
            −
          </button>
          <input
            id={fieldId}
            ref={inputRef as RefObject<HTMLInputElement | null>}
            type="number"
            min={minVal}
            max={20}
            disabled={disabled}
            value={rawStr ?? ""}
            placeholder={field === "adults" ? "e.g., 2" : "0"}
            onChange={(e) => onChange({ [field]: e.target.value })}
            className="tb-stepper-input font-mono-num"
          />
          <button
            type="button"
            disabled={disabled}
            onClick={() => adjust(1)}
            className="tb-stepper-btn"
            aria-label={`Increase ${field}`}
          >
            +
          </button>
        </div>
      </div>
    );
  }

  if (field === "total_budget") {
    return (
      <div className="tb-clarify-field">
        <label htmlFor={fieldId} className="tb-field-label">
          Total budget
        </label>
        <div className="flex gap-2">
          <select
            aria-label="Budget currency"
            disabled={disabled}
            value={values.currency ?? "INR"}
            onChange={(e) => onChange({ currency: e.target.value })}
            className="input-tactile rounded-xl px-2.5 py-2 text-xs font-mono-num"
          >
            <option value="INR">INR</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
            <option value="JPY">JPY</option>
          </select>
          <input
            id={fieldId}
            ref={inputRef as RefObject<HTMLInputElement | null>}
            type="number"
            min={1}
            disabled={disabled}
            value={values.total_budget ?? ""}
            onChange={(e) => onChange({ total_budget: e.target.value })}
            placeholder="e.g., 200000"
            className="input-tactile flex-1 rounded-xl px-3.5 py-2 text-sm font-mono-num"
          />
        </div>
      </div>
    );
  }

  if (field === "currency") {
    return (
      <div className="tb-clarify-field">
        <label htmlFor={fieldId} className="tb-field-label">
          Budget currency
        </label>
        <select
          id={fieldId}
          ref={inputRef as RefObject<HTMLSelectElement | null>}
          disabled={disabled}
          value={values.currency ?? ""}
          onChange={(e) => onChange({ currency: e.target.value })}
          className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
        >
          <option value="">Select currency...</option>
          <option value="INR">INR (₹)</option>
          <option value="USD">USD ($)</option>
          <option value="EUR">EUR (€)</option>
          <option value="GBP">GBP (£)</option>
          <option value="JPY">JPY (¥)</option>
          <option value="SGD">SGD (S$)</option>
          <option value="AED">AED</option>
        </select>
      </div>
    );
  }

  if (field === "cabin_class") {
    return (
      <div className="tb-clarify-field">
        <label htmlFor={fieldId} className="tb-field-label">
          Cabin class
        </label>
        <select
          id={fieldId}
          ref={inputRef as RefObject<HTMLSelectElement | null>}
          disabled={disabled}
          value={values.cabin_class ?? ""}
          onChange={(e) =>
            onChange({ cabin_class: e.target.value as CabinClass | "" })
          }
          className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
        >
          <option value="">Select cabin class...</option>
          <option value="ECONOMY">Economy</option>
          <option value="PREMIUM_ECONOMY">Premium Economy</option>
          <option value="BUSINESS">Business</option>
          <option value="FIRST">First</option>
        </select>
      </div>
    );
  }

  if (field === "travel_style") {
    return (
      <div className="tb-clarify-field">
        <label htmlFor={fieldId} className="tb-field-label">
          Travel style
        </label>
        <select
          id={fieldId}
          ref={inputRef as RefObject<HTMLSelectElement | null>}
          disabled={disabled}
          value={values.travel_style ?? ""}
          onChange={(e) =>
            onChange({ travel_style: e.target.value as TravelStyle | "" })
          }
          className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
        >
          <option value="">Select travel style...</option>
          <option value="BUDGET">Budget</option>
          <option value="STANDARD">Standard</option>
          <option value="LUXURY">Luxury</option>
        </select>
      </div>
    );
  }

  if (field === "origin_airport" || field === "destination_airport") {
    const val =
      field === "origin_airport"
        ? (values.origin_airport ?? "")
        : (values.destination_airport ?? "");
    return (
      <div className="tb-clarify-field">
        <label htmlFor={fieldId} className="tb-field-label">
          {formatMissingFieldLabel(field)}
        </label>
        <input
          id={fieldId}
          ref={inputRef as RefObject<HTMLInputElement | null>}
          type="text"
          disabled={disabled}
          value={val}
          onChange={(e) =>
            onChange(
              field === "origin_airport"
                ? { origin_airport: e.target.value }
                : { destination_airport: e.target.value },
            )
          }
          placeholder="3-letter airport code (e.g., BOM, NRT)"
          className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm font-mono-num uppercase"
        />
      </div>
    );
  }

  // Graceful fallback for unknown missing_fields
  if (!KNOWN_FIELDS.has(field)) {
    return (
      <div className="tb-clarify-field">
        <label htmlFor={fieldId} className="tb-field-label">
          {formatMissingFieldLabel(field)}
        </label>
        <input
          id={fieldId}
          ref={inputRef as RefObject<HTMLInputElement | null>}
          type="text"
          disabled={disabled}
          value={values.free_text ?? ""}
          onChange={(e) => onChange({ free_text: e.target.value })}
          placeholder="Provide additional details..."
          className="input-tactile w-full rounded-xl px-3.5 py-2.5 text-sm"
        />
      </div>
    );
  }

  return null;
}
