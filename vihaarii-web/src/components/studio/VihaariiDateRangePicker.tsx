"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  getEmptyDateSnapshot,
  getTodayIsoDate,
  subscribeNoop,
} from "../../utils/travelIntent";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const DOW_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const DOW_MINI = ["S", "M", "T", "W", "T", "F", "S"] as const;

const FIXED_HOLIDAYS: Record<string, string> = {
  "01-01": "New Year's Day",
  "01-26": "Republic Day",
  "05-01": "Labour Day",
  "08-15": "Independence Day",
  "10-02": "Gandhi Jayanti",
  "12-25": "Christmas Day",
  "12-31": "New Year's Eve",
};

export type DatePresetKind = "weekend" | "4d" | "7d" | "10d";

export function makeLocal(y: number, m: number, d: number): Date {
  const dt = new Date(y, m, d);
  dt.setHours(0, 0, 0, 0);
  return dt;
}

export function addDays(d: Date, n: number): Date {
  return makeLocal(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Timezone-safe YYYY-MM-DD formatter (avoids UTC shift in IST +05:30). */
export function toLocalIso(d: Date | null): string {
  if (!d) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function parseLocalIso(iso?: string): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const parsed = makeLocal(y, m - 1, d);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return null;
  }
  return parsed;
}

export function sameDay(a: Date | null, b: Date | null): boolean {
  return Boolean(
    a &&
      b &&
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate(),
  );
}

export function diffDays(a: Date, b: Date): number {
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86_400_000);
}

export function computePresetRange(
  kind: DatePresetKind,
  today: Date,
  currentStart: Date | null,
): { start: Date; end: Date } {
  let s =
    currentStart && currentStart >= today ? currentStart : addDays(today, 1);
  let e: Date;
  if (kind === "weekend") {
    const daysToFri = (5 - today.getDay() + 7) % 7 || 7;
    s = addDays(today, daysToFri);
    e = addDays(s, 2);
  } else if (kind === "4d") {
    e = addDays(s, 3);
  } else if (kind === "7d") {
    e = addDays(s, 6);
  } else {
    e = addDays(s, 9);
  }
  return { start: s, end: e };
}

function fmtShort(d: Date | null): string {
  return d ? `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]} ${d.getFullYear()}` : "";
}

function fmtCompact(d: Date | null): string {
  return d ? `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]}` : "";
}

function CalendarGlyph() {
  return (
    <svg
      viewBox="0 0 18 18"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="3.5" width="13" height="12" rx="2.5" />
      <path d="M5.75 2v3M12.25 2v3M2.5 7.5h13" />
    </svg>
  );
}

export interface VihaariiDateRangePickerProps {
  tripType: "roundtrip" | "oneway";
  departureDate: string;
  returnDate: string;
  onChange: (next: { departureDate: string; returnDate: string }) => void;
  onRequestRoundTrip?: () => void;
}

export function VihaariiDateRangePicker({
  tripType,
  departureDate,
  returnDate,
  onChange,
  onRequestRoundTrip,
}: VihaariiDateRangePickerProps) {
  const todayIso = useSyncExternalStore(
    subscribeNoop,
    getTodayIsoDate,
    getEmptyDateSnapshot,
  );
  const today = useMemo(() => parseLocalIso(todayIso), [todayIso]);

  const start = useMemo(() => parseLocalIso(departureDate), [departureDate]);
  const end = useMemo(
    () => (tripType === "oneway" ? null : parseLocalIso(returnDate)),
    [returnDate, tripType],
  );

  const [open, setOpen] = useState(false);
  const [activeField, setActiveField] = useState<"start" | "end">("start");
  const [hoverDate, setHoverDate] = useState<Date | null>(null);
  const [view, setView] = useState(() => {
    const initial =
      parseLocalIso(departureDate) ??
      parseLocalIso(getTodayIsoDate()) ??
      makeLocal(2026, 0, 1);
    return { year: initial.getFullYear(), month: initial.getMonth() };
  });
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDocClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDocClick);
    };
  }, [open]);

  function openFor(field: "start" | "end") {
    if (field === "end" && tripType === "oneway") {
      onRequestRoundTrip?.();
    }
    setActiveField(field === "end" ? "end" : "start");
    const minAnchor = today ?? makeLocal(2026, 0, 1);
    const anchor = start && start >= minAnchor ? start : minAnchor;
    setView({ year: anchor.getFullYear(), month: anchor.getMonth() });
    setOpen(true);
  }

  function handleDayClick(dt: Date) {
    if (today && dt < today) return;
    if (tripType === "oneway") {
      onChange({ departureDate: toLocalIso(dt), returnDate: "" });
      setOpen(false);
      return;
    }
    if (activeField === "start" || !start || dt < start) {
      onChange({ departureDate: toLocalIso(dt), returnDate: "" });
      setActiveField("end");
      return;
    }
    onChange({ departureDate: toLocalIso(start), returnDate: toLocalIso(dt) });
    setHoverDate(null);
    setActiveField("start");
  }

  function applyPreset(kind: DatePresetKind) {
    const baseToday = today ?? makeLocal(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
    const { start: s, end: e } = computePresetRange(kind, baseToday, start);
    onChange({ departureDate: toLocalIso(s), returnDate: toLocalIso(e) });
    setView({ year: s.getFullYear(), month: s.getMonth() });
    setActiveField("start");
  }

  function shiftMonth(delta: number) {
    const next = makeLocal(view.year, view.month + delta, 1);
    if (today) {
      const min = makeLocal(today.getFullYear(), today.getMonth(), 1);
      if (next < min) return;
    }
    setView({ year: next.getFullYear(), month: next.getMonth() });
  }

  const nights = start && end && end >= start ? diffDays(start, end) : null;
  const secondMonth = makeLocal(view.year, view.month + 1, 1);
  const atMinMonth = Boolean(
    today && view.year === today.getFullYear() && view.month === today.getMonth(),
  );

  function renderMonth(year: number, month: number, secondary = false) {
    const offset = makeLocal(year, month, 1).getDay();
    const total = makeLocal(year, month + 1, 0).getDate();
    const complete = tripType === "roundtrip" && Boolean(start && end && end >= start);
    const previewing =
      tripType === "roundtrip" &&
      activeField === "end" &&
      Boolean(start && !end && hoverDate && hoverDate > start);

    return (
      <div className={secondary ? "vdp-month-col vdp-month-secondary" : "vdp-month-col"}>
        <div className="vdp-month-title">
          {MONTHS[month]} {year}
        </div>
        <div className="vdp-dow-row" aria-hidden="true">
          {DOW_MINI.map((d, i) => (
            <span
              key={i}
              className={`vdp-dow-cell ${i === 0 || i === 6 ? "is-weekend" : ""}`}
            >
              {d}
            </span>
          ))}
        </div>
        <div className="vdp-days-grid">
          {Array.from({ length: offset }).map((_, i) => (
            <div key={`e-${i}`} className="vdp-day-cell" />
          ))}
          {Array.from({ length: total }).map((_, idx) => {
            const day = idx + 1;
            const dt = makeLocal(year, month, day);
            const past = Boolean(today && dt < today);
            const isToday = sameDay(dt, today);
            const isStart = sameDay(dt, start);
            const isEnd = tripType === "roundtrip" && sameDay(dt, end);
            const isEdge = isStart || isEnd;
            const inRange = Boolean(complete && start && end && dt > start && dt < end);
            const inPreview = Boolean(previewing && start && hoverDate && dt > start && dt < hoverDate);
            const isPreviewEnd = Boolean(previewing && sameDay(dt, hoverDate));
            const holidayKey = `${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const holiday = FIXED_HOLIDAYS[holidayKey];

            const cellClasses = ["vdp-day-cell"];
            if (inRange || (complete && (isStart || isEnd) && !sameDay(start, end))) {
              cellClasses.push("is-in-range");
            } else if (inPreview || (previewing && isStart) || isPreviewEnd) {
              cellClasses.push("is-in-preview");
            }
            if ((complete && isStart && !isEnd) || (previewing && isStart)) {
              cellClasses.push("is-cap-start");
            }
            if ((complete && isEnd && !isStart) || isPreviewEnd) {
              cellClasses.push("is-cap-end");
            }

            const btnClasses = ["vdp-day-btn"];
            if (past) btnClasses.push("is-past");
            if (isEdge) btnClasses.push("is-edge");
            else if (isPreviewEnd) btnClasses.push("is-preview-end");
            else if (isToday) btnClasses.push("is-today");

            return (
              <div key={day} className={cellClasses.join(" ")}>
                <button
                  type="button"
                  disabled={past}
                  onMouseEnter={() => setHoverDate(dt)}
                  onMouseLeave={() => setHoverDate(null)}
                  onClick={() => handleDayClick(dt)}
                  title={holiday ? `${fmtShort(dt)} · ${holiday}` : fmtShort(dt)}
                  aria-label={fmtShort(dt)}
                  aria-pressed={isEdge}
                  className={btnClasses.join(" ")}
                >
                  {day}
                  {(isToday || holiday) && (
                    <span
                      aria-hidden="true"
                      className={`vdp-dot ${
                        isEdge ? "is-on-edge" : isToday ? "is-today-dot" : "is-holiday-dot"
                      }`}
                    />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="vdp-wrap">
      <div className="vdp-triggers">
        {/* Departure Trigger */}
        <div className="min-w-0">
          <div className="tb-field-label">Departure Date</div>
          <button
            type="button"
            id="tb-dep-date"
            onClick={() => openFor("start")}
            aria-expanded={open && activeField === "start"}
            className={`input-tactile vdp-trigger-btn ${
              open && activeField === "start" ? "is-focused" : ""
            }`}
          >
            <span className="vdp-trigger-text">
              <span className={`vdp-trigger-date font-mono-num ${start ? "is-filled" : ""}`}>
                {start ? fmtShort(start) : "Select date"}
              </span>
              {start && (
                <span className="vdp-trigger-dow">{DOW_SHORT[start.getDay()]}</span>
              )}
            </span>
            <span className="vdp-trigger-icon">
              <CalendarGlyph />
            </span>
          </button>
        </div>

        {/* Return Trigger */}
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="tb-field-label" style={{ marginBottom: 0 }}>
              Return Date
            </span>
            {nights !== null && (
              <span className="vdp-nights-inline font-mono-num">
                {nights === 0 ? "Same day" : `${nights + 1}D · ${nights}N`}
              </span>
            )}
          </div>
          <button
            type="button"
            id="tb-ret-date"
            onClick={() => openFor("end")}
            aria-expanded={open && activeField === "end"}
            className={`input-tactile vdp-trigger-btn ${
              tripType === "oneway"
                ? "is-oneway"
                : open && activeField === "end"
                  ? "is-focused"
                  : ""
            }`}
          >
            <span className="vdp-trigger-text">
              <span className={`vdp-trigger-date font-mono-num ${end ? "is-filled" : ""}`}>
                {tripType === "oneway"
                  ? "One way"
                  : end
                    ? fmtShort(end)
                    : "Select date"}
              </span>
              {end && (
                <span className="vdp-trigger-dow">{DOW_SHORT[end.getDay()]}</span>
              )}
            </span>
            <span className="vdp-trigger-icon">
              <CalendarGlyph />
            </span>
          </button>
        </div>
      </div>

      {/* Popover (Desktop) / Bottom Sheet (Mobile) */}
      {open && (
        <>
          <div
            className="vdp-backdrop"
            aria-hidden="true"
            onClick={() => setOpen(false)}
          />
          <div
            role="dialog"
            aria-label="Select travel dates"
            className="card-tactile vdp-popover"
          >
            {/* Header Strip */}
            <div className="vdp-head">
              <div className="vdp-seg" role="tablist" aria-label="Active date field">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeField === "start"}
                  onClick={() => setActiveField("start")}
                  className={`vdp-seg-btn ${activeField === "start" ? "is-active" : ""}`}
                >
                  Departure
                </button>
                {tripType === "roundtrip" && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeField === "end"}
                    onClick={() => setActiveField("end")}
                    className={`vdp-seg-btn ${activeField === "end" ? "is-active" : ""}`}
                  >
                    Return
                  </button>
                )}
              </div>

              <div className="vdp-nav-group">
                {!atMinMonth && today && (
                  <button
                    type="button"
                    onClick={() =>
                      setView({ year: today.getFullYear(), month: today.getMonth() })
                    }
                    className="vdp-today-btn font-mono-num"
                  >
                    Today
                  </button>
                )}
                <button
                  type="button"
                  disabled={atMinMonth}
                  onClick={() => shiftMonth(-1)}
                  className="vdp-nav-btn"
                  aria-label="Previous month"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="vdp-nav-btn"
                  aria-label="Next month"
                >
                  ›
                </button>
              </div>
            </div>

            {/* Dual Month Grid */}
            <div className="vdp-months-grid">
              {renderMonth(view.year, view.month, false)}
              {renderMonth(secondMonth.getFullYear(), secondMonth.getMonth(), true)}
            </div>

            {/* Quick Duration Chips */}
            {tripType === "roundtrip" && (
              <div className="vdp-presets">
                <span className="vdp-presets-label font-mono-num">Quick</span>
                {(
                  [
                    ["weekend", "Next Weekend"],
                    ["4d", "4 Days"],
                    ["7d", "1 Week"],
                    ["10d", "10 Days"],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => applyPreset(k)}
                    className="vdp-preset-btn chip-press"
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}

            {/* Footer Actions */}
            <div className="vdp-footer">
              <div className="vdp-summary">
                {start && end ? (
                  <span>
                    <strong className="text-primary">
                      {fmtCompact(start)} → {fmtCompact(end)}
                    </strong>
                    <span className="vdp-summary-badge font-mono-num">
                      {nights === 0 ? "Same day" : `${(nights ?? 0) + 1}D · ${nights}N`}
                    </span>
                  </span>
                ) : start ? (
                  <span>
                    From <strong className="text-primary">{fmtCompact(start)}</strong> — pick return
                  </span>
                ) : (
                  "Pick a departure date"
                )}
              </div>

              <div className="vdp-footer-actions">
                <button
                  type="button"
                  onClick={() => {
                    onChange({ departureDate: "", returnDate: "" });
                    setActiveField("start");
                  }}
                  className="vdp-clear-btn"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (tripType === "roundtrip" && start && !end) {
                      onChange({
                        departureDate: toLocalIso(start),
                        returnDate: toLocalIso(start),
                      });
                    }
                    setOpen(false);
                  }}
                  className="btn-primary vdp-apply-btn"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default VihaariiDateRangePicker;
