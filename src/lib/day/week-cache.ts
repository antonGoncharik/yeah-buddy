import { peekJson, writeJson } from "@/lib/api-cache";
import type { DayWithMeals } from "@/lib/day/map";
import { sumMeals } from "@/lib/nutrition";
import { isRecord } from "@/lib/read";
import type { DayHistoryRow } from "@/lib/types";

export const WEEK_CACHE_URL = "/api/days/week";

export function historyRowFromDay(day: DayWithMeals): DayHistoryRow {
  const fact = sumMeals(day.meals);
  return {
    date: day.date,
    is_training_day: day.is_training_day,
    target_protein: day.target_protein,
    target_fat: day.target_fat,
    target_carbs: day.target_carbs,
    target_kcal: day.target_kcal,
    body_weight: day.body_weight,
    waist_cm: day.waist_cm,
    caught_up: day.caught_up,
    fact_protein: fact.protein,
    fact_fat: fact.fat,
    fact_carbs: fact.carbs,
    fact_kcal: fact.kcal,
  };
}

/** Patch one day inside a cached week payload. Null when that date is not in the window. */
export function withWeekDay(
  payload: unknown,
  date: string,
  day: DayHistoryRow | null,
): unknown | null {
  if (!isRecord(payload) || !Array.isArray(payload.items)) {
    return null;
  }

  let changed = false;
  const items = payload.items.map((item) => {
    if (!isRecord(item) || item.date !== date) {
      return item;
    }
    changed = true;
    return { ...item, day };
  });

  if (!changed) {
    return null;
  }

  return { ...payload, items };
}

export function syncWeekCache(date: string, day: DayWithMeals | null): void {
  const next = withWeekDay(
    peekJson(WEEK_CACHE_URL),
    date,
    day ? historyRowFromDay(day) : null,
  );
  if (next) {
    writeJson(WEEK_CACHE_URL, next);
  }
}
