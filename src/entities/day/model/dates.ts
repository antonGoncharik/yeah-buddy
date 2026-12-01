import {
  calendarToday,
  FUTURE_DAY_LOOKAHEAD,
  isIsoDate,
  shiftIsoDate,
} from "@/shared/lib/calendar";
import {
  DAY_EXISTS_REPLACE,
  MEAL_EXISTS_REPLACE,
  PAST_DAY_LOCKED,
  SOURCE_MEAL_EMPTY,
  YESTERDAY_MEAL_EMPTY,
  YESTERDAY_MISSING,
} from "@/shared/lib/core";

export {
  calendarDateInTimeZone,
  calendarToday,
  inclusiveDayCount,
  isIsoDate,
  longestDateGap,
  nextIsoDate,
  previousIsoDate,
  resolveStartDate,
  shiftIsoDate,
  visibleTodayDate,
  weekStartMonday,
} from "@/shared/lib/calendar";

export class DayConflictError extends Error {
  readonly code = "DAY_EXISTS";

  constructor() {
    super(DAY_EXISTS_REPLACE);
  }
}

export class YesterdayMissingError extends Error {
  constructor() {
    super(YESTERDAY_MISSING);
  }
}

export class YesterdayMealEmptyError extends Error {
  constructor() {
    super(YESTERDAY_MEAL_EMPTY);
  }
}

export class SourceDayMissingError extends Error {
  constructor() {
    super("В этот день записей нет.");
  }
}

export class SourceMealEmptyError extends Error {
  constructor() {
    super(SOURCE_MEAL_EMPTY);
  }
}

export class MealConflictError extends Error {
  readonly code = "MEAL_EXISTS";

  constructor() {
    super(MEAL_EXISTS_REPLACE);
  }
}

export class PastDayLockedError extends Error {
  constructor() {
    super(PAST_DAY_LOCKED);
  }
}

export function isPastDayDate(date: string, today = calendarToday()): boolean {
  return isIsoDate(date) && date < today;
}

/** Today plus this many previous calendar days stay fully editable. */
export const WRITABLE_DAY_LOOKBACK = 2;

/** Future days open for advance meal prep. */
export const WRITABLE_DAY_LOOKAHEAD = FUTURE_DAY_LOOKAHEAD;

/** Empty days this far back can still be filled, marked as catch-up. */
export const CATCH_UP_DAY_LOOKBACK = 7;

export interface DayWriteState {
  caught_up: boolean;
  has_food: boolean;
}

export function earliestWritableDayDate(today: string): string {
  return shiftIsoDate(today, -WRITABLE_DAY_LOOKBACK);
}

export function latestWritableDayDate(today: string): string {
  return shiftIsoDate(today, WRITABLE_DAY_LOOKAHEAD);
}

export function earliestCatchUpDayDate(today: string): string {
  return shiftIsoDate(today, -CATCH_UP_DAY_LOOKBACK);
}

function isDateOnOrBefore(date: string, today: string): boolean {
  return isIsoDate(date) && isIsoDate(today) && date <= today;
}

export function isFuturePlanDayDate(date: string, today: string): boolean {
  return (
    isIsoDate(date) &&
    isIsoDate(today) &&
    date > today &&
    date <= latestWritableDayDate(today)
  );
}

export function isHonestWritableDayDate(date: string, today: string): boolean {
  return (
    isIsoDate(date) &&
    isIsoDate(today) &&
    date >= earliestWritableDayDate(today) &&
    date <= latestWritableDayDate(today)
  );
}

export function isCatchUpWindowDate(date: string, today: string): boolean {
  return (
    isDateOnOrBefore(date, today) &&
    date >= earliestCatchUpDayDate(today) &&
    date < earliestWritableDayDate(today)
  );
}

/** Date sits in the honest window (including future lookahead) or the catch-up lookback. */
export function isWritableDayDate(date: string, today: string): boolean {
  return (
    isIsoDate(date) &&
    isIsoDate(today) &&
    date >= earliestCatchUpDayDate(today) &&
    date <= latestWritableDayDate(today)
  );
}

export function writeStateFromDay(
  day: {
    caught_up: boolean;
    meals: Array<{ items: unknown[] }>;
  } | null,
): DayWriteState | null {
  if (!day) {
    return null;
  }

  return {
    caught_up: day.caught_up,
    has_food: day.meals.some((meal) => meal.items.length > 0),
  };
}

export function writeStateFromHistory(
  day: {
    caught_up: boolean;
    fact_protein: number;
    fact_fat: number;
    fact_carbs: number;
    fact_kcal: number;
  } | null,
): DayWriteState | null {
  if (!day) {
    return null;
  }

  return {
    caught_up: day.caught_up,
    has_food:
      day.fact_protein > 0 ||
      day.fact_fat > 0 ||
      day.fact_carbs > 0 ||
      day.fact_kcal > 0,
  };
}

export function isDayWritable(
  date: string,
  today: string,
  day: DayWriteState | null,
): boolean {
  if (!isWritableDayDate(date, today)) {
    return false;
  }
  if (isHonestWritableDayDate(date, today)) {
    return true;
  }
  return day == null || day.caught_up || !day.has_food;
}

export function assertWritableDayDate(date: string, today: string): void {
  if (!isWritableDayDate(date, today)) {
    throw new PastDayLockedError();
  }
}

export function todayHomeHref(
  date: string | null | undefined,
  today = calendarToday(),
): string {
  if (
    !date ||
    !isIsoDate(date) ||
    date === today ||
    date > latestWritableDayDate(today)
  ) {
    return "/today";
  }

  return `/today?date=${encodeURIComponent(date)}`;
}

export function withDateQuery(
  path: string,
  date: string | null | undefined,
  today = calendarToday(),
): string {
  if (
    !date ||
    !isIsoDate(date) ||
    date === today ||
    date > latestWritableDayDate(today)
  ) {
    return path;
  }

  const join = path.includes("?") ? "&" : "?";
  return `${path}${join}date=${encodeURIComponent(date)}`;
}

export function nutritionHistoryHref(fromSettings = false): string {
  return fromSettings ? "/today/history?from=settings" : "/today/history";
}

export function nutritionWeekHref(fromSettings = false): string {
  return fromSettings ? "/today/week?from=settings" : "/today/week";
}

export function todayHistoryDayHref(
  date: string,
  fromSettings = false,
  today = calendarToday(),
): string {
  const params = new URLSearchParams();
  if (date && isIsoDate(date) && date < today) {
    params.set("date", date);
  }
  params.set("view", "history");
  if (fromSettings) {
    params.set("from", "settings");
  }
  return `/today?${params.toString()}`;
}
