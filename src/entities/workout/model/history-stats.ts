import {
  type DiaryRange,
  diaryRangeStart,
  inclusiveDayCount,
  isDiaryRange,
  longestDateGap,
  shiftIsoDate,
} from "@/entities/day/@x/workout";
import {
  SESSION_FEEL_LABELS,
  SESSION_FEELS,
  WORKOUT_KIND_LABELS,
} from "./labels";
import type { SessionFeel } from "./types/core";
import type { RecentWorkoutSession } from "./types/session";

export type WorkoutHistoryRange = DiaryRange;

export function isWorkoutHistoryRange(
  value: number,
): value is WorkoutHistoryRange {
  return isDiaryRange(value);
}

export type WorkoutHistoryStats = {
  count: number;
  dynamic: number;
  static: number;
  planHit: number;
  planTotal: number;
  asPlanned: number;
  templates: Array<{ name: string; count: number }>;
  feels: SessionFeels;
};

export type SessionFeels = {
  easy: number;
  close: number;
  miss: number;
};

/** A week without gym is a hole; rest days in a 3× week are not. */
export const GYM_GAP_DAYS = 7;

export function windowGymSessions(
  items: RecentWorkoutSession[],
  days: WorkoutHistoryRange,
  todayIso: string,
): RecentWorkoutSession[] {
  const start = rangeStart(todayIso, days);
  if (!start) {
    return [];
  }

  return items.filter((item) => {
    if (item.session.status !== "completed") {
      return false;
    }
    const date = item.session.session_date;
    return date >= start && date <= todayIso;
  });
}

export function summarizeWorkoutHistory(
  items: RecentWorkoutSession[],
): WorkoutHistoryStats {
  let dynamic = 0;
  let staticCount = 0;
  let planHit = 0;
  let planTotal = 0;
  let asPlanned = 0;
  const feels: SessionFeels = { easy: 0, close: 0, miss: 0 };
  const templateCounts = new Map<string, number>();

  for (const item of items) {
    if (item.session.workout_type === "static") {
      staticCount += 1;
    } else {
      dynamic += 1;
    }
    planHit += item.plan_hit ?? 0;
    planTotal += item.plan_total ?? 0;
    if (item.close_kind === "as_planned") {
      asPlanned += 1;
    }
    const feel = item.session.feel;
    if (feel) {
      feels[feel] += 1;
    }

    const name =
      item.template_name?.trim() ||
      WORKOUT_KIND_LABELS[item.session.workout_type];
    templateCounts.set(name, (templateCounts.get(name) ?? 0) + 1);
  }

  const templates = [...templateCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((left, right) => {
      if (right.count !== left.count) {
        return right.count - left.count;
      }
      return left.name.localeCompare(right.name, "ru");
    });

  return {
    count: items.length,
    dynamic,
    static: staticCount,
    planHit,
    planTotal,
    asPlanned,
    templates,
    feels,
  };
}

export function hasOlderThanRange(
  items: RecentWorkoutSession[],
  days: WorkoutHistoryRange,
  todayIso: string,
): boolean {
  const start = rangeStart(todayIso, days);
  if (!start) {
    return false;
  }

  return items.some((item) => {
    if (item.session.status !== "completed") {
      return false;
    }
    return item.session.session_date < start;
  });
}

export function pluralWorkouts(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod100 >= 11 && mod100 <= 14) {
    return "тренировок";
  }
  if (mod10 === 1) {
    return "тренировка";
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return "тренировки";
  }
  return "тренировок";
}

export function workoutsPerWeek(count: number, days: number): number {
  if (count <= 0 || days < 7) {
    return 0;
  }

  return Math.round((count / (days / 7)) * 10) / 10;
}

export function formatWeekRate(value: number): string {
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(1).replace(".", ",");
}

export function formatWorkoutsPerWeek(
  count: number,
  days: number,
): string | null {
  const value = workoutsPerWeek(count, days);
  if (value <= 0) {
    return null;
  }

  return `${formatWeekRate(value)} в неделю`;
}

export function formatFrequencyVsProgram(
  count: number,
  days: number,
  circleSize: number,
): string | null {
  const perWeek = formatWorkoutsPerWeek(count, days);
  if (!perWeek) {
    return null;
  }
  if (circleSize <= 0) {
    return perWeek;
  }

  return `${perWeek} · ${circleSize} в круге`;
}

export function sessionRateHalves(
  dates: string[],
  from: string,
  to: string,
): { first: number; second: number } | null {
  const days = inclusiveDayCount(from, to);
  if (days < 14) {
    return null;
  }

  const mid = shiftIsoDate(from, Math.floor(days / 2));
  const firstEnd = shiftIsoDate(mid, -1);
  if (firstEnd < from) {
    return null;
  }

  let firstCount = 0;
  let secondCount = 0;
  for (const date of new Set(dates)) {
    if (date < from || date > to) {
      continue;
    }
    if (date < mid) {
      firstCount += 1;
    } else {
      secondCount += 1;
    }
  }

  const first = workoutsPerWeek(firstCount, inclusiveDayCount(from, firstEnd));
  const second = workoutsPerWeek(secondCount, inclusiveDayCount(mid, to));
  if ((first <= 0 && second <= 0) || first === second) {
    return null;
  }

  return { first, second };
}

export function formatSessionRateHalves(halves: {
  first: number;
  second: number;
}): string {
  return `сначала ${formatWeekRate(halves.first)}, потом ${formatWeekRate(halves.second)} в неделю`;
}

export function countSessionFeels(
  items: Array<{ feel: SessionFeel | null }>,
): SessionFeels {
  const feels: SessionFeels = { easy: 0, close: 0, miss: 0 };
  for (const item of items) {
    if (item.feel == null) {
      continue;
    }
    feels[item.feel] += 1;
  }
  return feels;
}

export function formatSessionFeels(feels: SessionFeels): string | null {
  const parts = SESSION_FEELS.flatMap((key) => {
    const count = feels[key];
    if (count <= 0) {
      return [];
    }
    return [`${SESSION_FEEL_LABELS[key].toLowerCase()} ${count}`];
  });
  return parts.length > 0 ? parts.join(" · ") : null;
}

export function formatSessionCloseMix(
  asPlanned: number,
  count: number,
): string | null {
  if (count <= 0 || asPlanned <= 0) {
    return null;
  }
  if (asPlanned === count) {
    return "закрыты как план";
  }
  return `${asPlanned} как план`;
}

export function gymGapDays(from: string, to: string, dates: string[]): number {
  if (dates.length === 0) {
    return 0;
  }
  return longestDateGap(from, to, dates);
}

export function formatGymGap(
  from: string,
  to: string,
  dates: string[],
): string | null {
  const gap = gymGapDays(from, to, dates);
  if (gap < GYM_GAP_DAYS) {
    return null;
  }
  return `дыра ${gap} дн.`;
}

function rangeStart(
  todayIso: string,
  days: WorkoutHistoryRange,
): string | null {
  return diaryRangeStart(todayIso, days);
}
