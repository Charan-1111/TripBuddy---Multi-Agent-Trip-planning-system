import type { ActivityItem, DayPlan, Trip } from '../models';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Formats a calendar date string (YYYY-MM-DD) without parsing it as UTC midnight.
 * Prevents off-by-one day shifts across timezones.
 */
export function parseCalendarDate(dateLocal: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateLocal);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(year, month - 1, day);
  if (
    check.getFullYear() !== year ||
    check.getMonth() !== month - 1 ||
    check.getDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function formatCalendarDate(dateLocal: string, withWeekday = false): string {
  const parsed = parseCalendarDate(dateLocal);
  if (!parsed) return dateLocal;
  const dateObj = new Date(parsed.year, parsed.month - 1, parsed.day);
  const label = `${parsed.day} ${MONTH_NAMES[parsed.month - 1]}`;
  return withWeekday ? `${DAY_NAMES[dateObj.getDay()]}, ${label}` : label;
}

export function formatDateRange(startDate: string, endDate: string): string {
  const start = parseCalendarDate(startDate);
  const end = parseCalendarDate(endDate);
  if (!start || !end) return `${startDate} – ${endDate}`;
  if (start.year === end.year && start.month === end.month) {
    return `${start.day}–${end.day} ${MONTH_NAMES[end.month - 1]} ${end.year}`;
  }
  if (start.year === end.year) {
    return `${start.day} ${MONTH_NAMES[start.month - 1]} – ${end.day} ${MONTH_NAMES[end.month - 1]} ${end.year}`;
  }
  return `${formatCalendarDate(startDate)} ${start.year} – ${formatCalendarDate(endDate)} ${end.year}`;
}

export function addDaysToCalendarDate(dateLocal: string, daysToAdd: number): string {
  const parsed = parseCalendarDate(dateLocal);
  if (!parsed) return dateLocal;
  const d = new Date(parsed.year, parsed.month - 1, parsed.day + daysToAdd);
  return toCalendarDateString(d);
}

export function toCalendarDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function relativeFutureDate(daysFromNow: number, baseDate: Date = new Date()): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + daysFromNow);
  return toCalendarDateString(d);
}

export function calendarDaysBetween(startDate: string, endDate: string): number {
  const start = parseCalendarDate(startDate);
  const end = parseCalendarDate(endDate);
  if (!start || !end) return 0;
  const s = Date.UTC(start.year, start.month - 1, start.day);
  const e = Date.UTC(end.year, end.month - 1, end.day);
  return Math.round((e - s) / 86_400_000);
}

export function compareCalendarDates(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function timeToMinutes(hhmm: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export interface ActivityConflict {
  firstId: string;
  secondId: string;
  message: string;
}

/**
 * Returns overlapping activities within a single day sorted chronologically.
 */
export function findDayConflicts(activities: ActivityItem[]): ActivityConflict[] {
  const timed = activities
    .map((a) => ({
      item: a,
      start: timeToMinutes(a.startTime),
      end: timeToMinutes(a.endTime),
    }))
    .filter(
      (entry): entry is { item: ActivityItem; start: number; end: number } =>
        entry.start !== null && entry.end !== null && entry.end > entry.start
    )
    .sort((a, b) => a.start - b.start);

  const conflicts: ActivityConflict[] = [];
  for (let i = 0; i < timed.length - 1; i++) {
    const curr = timed[i];
    const next = timed[i + 1];
    if (next.start < curr.end) {
      conflicts.push({
        firstId: curr.item.id,
        secondId: next.item.id,
        message: `${curr.item.title} (${curr.item.startTime}–${curr.item.endTime}) overlaps with ${next.item.title} (${next.item.startTime}–${next.item.endTime})`,
      });
    }
  }
  return conflicts;
}

export function sortActivitiesByTime(activities: ActivityItem[]): ActivityItem[] {
  return [...activities].sort((a, b) => {
    const ta = timeToMinutes(a.startTime) ?? 0;
    const tb = timeToMinutes(b.startTime) ?? 0;
    return ta - tb;
  });
}

export function getTodayInTimezone(timezone: string, now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback to device local date if Intl timezone is unsupported.
  }
  return toCalendarDateString(now);
}

export function getCurrentTimeInTimezone(timezone: string, now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const h = parts.find((p) => p.type === 'hour')?.value;
    const m = parts.find((p) => p.type === 'minute')?.value;
    if (h && m) return `${h}:${m}`;
  } catch {
    // Fallback
  }
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function resolveActiveDay(
  trip: Trip,
  manualDayId?: string,
  now: Date = new Date()
): { day: DayPlan | undefined; state: 'before' | 'during' | 'after' | 'empty' } {
  if (trip.days.length === 0) return { day: undefined, state: 'empty' };
  if (manualDayId) {
    const found = trip.days.find((d) => d.id === manualDayId);
    if (found) return { day: found, state: 'during' };
  }
  const today = getTodayInTimezone(trip.timezone, now);
  if (compareCalendarDates(today, trip.startDate) < 0) {
    return { day: trip.days[0], state: 'before' };
  }
  if (compareCalendarDates(today, trip.endDate) > 0) {
    return { day: trip.days[trip.days.length - 1], state: 'after' };
  }
  const exact = trip.days.find((d) => d.dateLocal === today) ?? trip.days[0];
  return { day: exact, state: 'during' };
}

export function getNextActivity(day: DayPlan | undefined): ActivityItem | undefined {
  if (!day || day.activities.length === 0) return undefined;
  const sorted = sortActivitiesByTime(day.activities);
  return sorted.find((a) => !a.completed);
}

export function formatRelativeSavedTime(savedAt: number | undefined, now: number = Date.now()): string {
  if (!savedAt) return 'Not saved locally';
  const diffSec = Math.max(0, Math.floor((now - savedAt) / 1000));
  if (diffSec < 60) return 'Saved just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Saved ${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Saved ${diffHr}h ago`;
  const d = new Date(savedAt);
  return `Saved ${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
}

export function maskEmail(email: string): string {
  const [user, domain] = email.split('@');
  if (!user || !domain) return email;
  if (user.length <= 2) return `${user[0] ?? '*'}*@${domain}`;
  return `${user.slice(0, 2)}${'*'.repeat(Math.min(5, user.length - 2))}@${domain}`;
}
