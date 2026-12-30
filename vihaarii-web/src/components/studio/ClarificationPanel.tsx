"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { TravelIntent } from "./types";
import {
  buildClarificationMessage,
  getEmptyDateSnapshot,
  getTodayIsoDate,
  parseIsoDateParts,
  subscribeNoop,
  type ClarificationFormValues,
} from "../../utils/travelIntent";
import { ClarificationField } from "./ClarificationField";

interface ClarificationPanelProps {
  missingFields: string[];
  travelIntent: TravelIntent | null;
  disabled: boolean;
  onSubmit: (values: ClarificationFormValues) => void;
  onUseCurrentLocation?: () => void;
}

export function ClarificationPanel({
  missingFields,
  travelIntent,
  disabled,
  onSubmit,
  onUseCurrentLocation,
}: ClarificationPanelProps) {
  const [draftValues, setDraftValues] = useState<ClarificationFormValues>({});

  const firstInputRef = useRef<HTMLInputElement | HTMLSelectElement | null>(
    null,
  );
  const today = useSyncExternalStore(
    subscribeNoop,
    getTodayIsoDate,
    getEmptyDateSnapshot,
  );

  const values: ClarificationFormValues = {
    origin: draftValues.origin ?? travelIntent?.origin ?? "",
    destination: draftValues.destination ?? travelIntent?.destination ?? "",
    departure_date:
      draftValues.departure_date ?? travelIntent?.departure_date ?? "",
    return_date: draftValues.return_date ?? travelIntent?.return_date ?? "",
    trip_type: draftValues.trip_type ?? travelIntent?.trip_type ?? "",
    adults:
      draftValues.adults ??
      (travelIntent?.adults ? String(travelIntent.adults) : ""),
    children:
      draftValues.children ??
      (travelIntent?.children ? String(travelIntent.children) : ""),
    infants:
      draftValues.infants ??
      (travelIntent?.infants ? String(travelIntent.infants) : ""),
    total_budget:
      draftValues.total_budget ??
      (travelIntent?.total_budget ? String(travelIntent.total_budget) : ""),
    currency: draftValues.currency ?? travelIntent?.currency ?? "",
    cabin_class: draftValues.cabin_class ?? travelIntent?.cabin_class ?? "",
    travel_style: draftValues.travel_style ?? travelIntent?.travel_style ?? "",
    origin_airport: draftValues.origin_airport,
    destination_airport: draftValues.destination_airport,
    invalid_departure_date: draftValues.invalid_departure_date,
    invalid_return_date: draftValues.invalid_return_date,
    conflicting_trip_type: draftValues.conflicting_trip_type,
    free_text: draftValues.free_text,
  };

  // Focus the first relevant input when clarification fields change
  useEffect(() => {
    if (missingFields.length > 0 && !disabled) {
      const timer = setTimeout(() => {
        firstInputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [missingFields, disabled]);

  if (missingFields.length === 0) {
    return null;
  }

  const effectiveDepDate =
    values.invalid_departure_date?.trim() ||
    values.departure_date?.trim() ||
    travelIntent?.departure_date ||
    "";
  const effectiveRetDate =
    values.invalid_return_date?.trim() ||
    values.return_date?.trim() ||
    travelIntent?.return_date ||
    "";

  let validationError = "";
  if (
    today &&
    effectiveDepDate &&
    parseIsoDateParts(effectiveDepDate) &&
    effectiveDepDate < today
  ) {
    validationError = "Departure date must be today or in the future.";
  } else if (
    effectiveDepDate &&
    effectiveRetDate &&
    parseIsoDateParts(effectiveDepDate) &&
    parseIsoDateParts(effectiveRetDate) &&
    effectiveRetDate < effectiveDepDate
  ) {
    validationError = "Return date must be on or after the departure date.";
  } else if (
    missingFields.includes("adults") &&
    values.adults !== undefined &&
    values.adults !== "" &&
    Number(values.adults) < 1
  ) {
    validationError = "At least 1 adult traveler is required.";
  }

  const previewSentence = buildClarificationMessage(values, missingFields);
  const canSubmit = !disabled && !validationError && previewSentence.length > 0;

  function handlePatch(patch: Partial<ClarificationFormValues>) {
    setDraftValues((prev) => ({ ...prev, ...patch }));
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmit(values);
  }

  const needsOrigin = missingFields.includes("origin");

  return (
    <form
      onSubmit={handleFormSubmit}
      className="card-tactile rounded-2xl p-4 space-y-3 tb-clarify-panel animate-in"
      aria-label="Answer clarification questions"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-10 font-mono-num uppercase font-bold text-accent">
            Quick Details Needed
          </div>
          <p className="text-xs text-secondary m-0">
            Fill in any details below or reply naturally in the chat box.
          </p>
        </div>

        {needsOrigin && onUseCurrentLocation && (
          <button
            type="button"
            disabled={disabled}
            onClick={onUseCurrentLocation}
            className="px-3 py-1.5 rounded-xl bg-subtle border border-warm hover:border-strong text-11 font-bold text-teal transition"
          >
            📍 Use Current Location
          </button>
        )}
      </div>

      <div className="tb-clarify-grid">
        {missingFields.map((field, idx) => (
          <ClarificationField
            key={field}
            field={field}
            values={values}
            minReturnDate={effectiveDepDate || today}
            disabled={disabled}
            inputRef={idx === 0 ? firstInputRef : undefined}
            onChange={handlePatch}
          />
        ))}
      </div>

      {validationError && (
        <div className="text-xs font-semibold text-accent" role="alert">
          {validationError}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-warm">
        <span className="text-11 text-muted">
          You can answer one or multiple fields at once.
        </span>
        <button
          type="submit"
          disabled={!canSubmit}
          className="btn-primary px-4 py-2 rounded-xl text-xs"
        >
          Send Details →
        </button>
      </div>
    </form>
  );
}
