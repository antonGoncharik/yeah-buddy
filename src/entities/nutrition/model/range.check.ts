import {
  chronological,
  hasOlderThanRange,
  isNutritionRange,
  windowDays,
} from "./range";
import type { DayHistoryRow } from "./types";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function day(date: string): DayHistoryRow {
  return {
    date,
    is_training_day: false,
    target_protein: 0,
    target_fat: 0,
    target_carbs: 0,
    target_kcal: 0,
    body_weight: null,
    waist_cm: null,
    caught_up: false,
    fact_protein: 0,
    fact_fat: 0,
    fact_carbs: 0,
    fact_kcal: 0,
  };
}

const rows = [day("2026-09-14"), day("2026-09-01"), day("2026-08-31")];
assertEqual(isNutritionRange(14), true, "14 is a window");
assertEqual(isNutritionRange(7), false, "7 is not a window");
assertEqual(
  windowDays(rows, 14, "2026-09-14").map((item) => item.date),
  ["2026-09-14", "2026-09-01"],
  "14 days keeps the start and drops the day before",
);
assertEqual(
  hasOlderThanRange(rows, 14, "2026-09-14"),
  true,
  "older row exists",
);
assertEqual(
  hasOlderThanRange([day("2026-09-14")], 14, "2026-09-14"),
  false,
  "window is the whole log",
);
assertEqual(
  chronological([day("2026-09-02"), day("2026-09-01")]).map(
    (item) => item.date,
  ),
  ["2026-09-01", "2026-09-02"],
  "chronological flips the newest-first page",
);
