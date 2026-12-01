import { localClock } from "./clock";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Meal-prep and day planning lookahead window in calendar days. */
export const FUTURE_DAY_LOOKAHEAD = 7;

export function isIsoDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  if (year == null || month == null || day == null) {
    return false;
  }

  return (
    new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10) ===
    value
  );
}

export function resolveStartDate(
  value: string | undefined,
  today: string,
): string {
  if (
    value &&
    isIsoDate(value) &&
    value <= shiftIsoDate(today, FUTURE_DAY_LOOKAHEAD)
  ) {
    return value;
  }
  return today;
}

/** Keep the day the user picked; only take a new route date within the lookahead window. */
export function visibleTodayDate({
  current,
  today,
  routeDate,
  routeChanged,
}: {
  current: string;
  today: string;
  routeDate?: string;
  routeChanged: boolean;
}): string {
  return resolveStartDate(routeChanged ? routeDate : current, today);
}

export function shiftIsoDate(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return shifted.toISOString().slice(0, 10);
}

export function previousIsoDate(date: string): string {
  return shiftIsoDate(date, -1);
}

export function nextIsoDate(date: string): string {
  return shiftIsoDate(date, 1);
}

export function inclusiveDayCount(from: string, to: string): number {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    return 0;
  }
  return Math.round((end - start) / 86_400_000) + 1;
}

/** Consecutive days in [from, to] with none of the given dates. */
export function longestDateGap(
  from: string,
  to: string,
  dates: string[],
): number {
  const sorted = [...new Set(dates)].sort((left, right) =>
    left.localeCompare(right),
  );
  if (sorted.length === 0) {
    return inclusiveDayCount(from, to);
  }

  let longest = 0;
  let cursor = from;
  for (const date of sorted) {
    if (date > cursor) {
      longest = Math.max(
        longest,
        inclusiveDayCount(cursor, shiftIsoDate(date, -1)),
      );
    }
    cursor = shiftIsoDate(date, 1);
  }
  if (cursor <= to) {
    longest = Math.max(longest, inclusiveDayCount(cursor, to));
  }
  return longest;
}

/** Calendar week starting Monday, from an ISO date. */
export function weekStartMonday(isoDate: string): string {
  if (!isIsoDate(isoDate)) {
    return isoDate;
  }

  const [year, month, day] = isoDate.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const offset = weekday === 0 ? 6 : weekday - 1;
  return shiftIsoDate(isoDate, -offset);
}

export function calendarDateInTimeZone(
  timeZone: string,
  now = new Date(),
): string {
  return localClock(now, timeZone).date;
}

export function calendarToday(): string {
  return calendarDateInTimeZone(
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
}
