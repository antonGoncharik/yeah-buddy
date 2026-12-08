import type { DayHistoryRow } from "@/entities/nutrition/@x/ai";

import {
  formatAverageLine,
  halfWindow,
  logCoverageLine,
  worstKcalDays,
  worstProteinDays,
} from "./signal-nutrition-window";
import type { ReviewAverages } from "./types";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function day(patch: Partial<DayHistoryRow>): DayHistoryRow {
  return {
    date: "2026-09-01",
    is_training_day: false,
    target_protein: 150,
    target_fat: 60,
    target_carbs: 200,
    target_kcal: 2000,
    body_weight: null,
    waist_cm: null,
    caught_up: false,
    fact_protein: 150,
    fact_fat: 60,
    fact_carbs: 200,
    fact_kcal: 2000,
    ...patch,
  };
}

const averages: ReviewAverages = {
  count: 2,
  fact: { protein: 140, fat: 60, carbs: 180, kcal: 2000 },
  target: { protein: 150, fat: 70, carbs: 200, kcal: 2100 },
};
assertEqual(
  formatAverageLine("Отдых", averages),
  "Отдых · 2: 2000/2100 ккал, белок 140/150 г, жир 60/70 г, углеводы 180/200 г.",
  "average line",
);
assertEqual(
  logCoverageLine(6, 6, "2026-09-01", "2026-09-06", []),
  null,
  "short window",
);
assertEqual(
  logCoverageLine(14, 2, "2026-09-01", "2026-09-14", [
    "2026-09-01",
    "2026-09-10",
  ]),
  "Еда: записана 2 из 14 дней, дыра 8 дн..",
  "gap and missing days",
);

const eight = Array.from({ length: 8 }, (_, index) =>
  day({
    date: `2026-09-${String(index + 1).padStart(2, "0")}`,
    fact_protein: index < 4 ? 100 : 160,
  }),
);
assertEqual(halfWindow(eight.slice(0, 7)), null, "seven days is one window");
assertEqual(halfWindow(eight)?.first.fact.protein, 100, "first half");
assertEqual(halfWindow(eight)?.second.fact.protein, 160, "second half");

assertEqual(
  worstProteinDays([
    day({ date: "2026-09-01", fact_protein: 140 }),
    day({ date: "2026-09-02", fact_protein: 100, is_training_day: true }),
    day({ date: "2026-09-03", target_protein: 0, fact_protein: 0 }),
  ]),
  [{ date: "2026-09-02", miss: 50, training: true }],
  "protein miss under 20 g is quiet",
);
assertEqual(
  worstKcalDays([
    day({ date: "2026-09-01", fact_kcal: 1850 }),
    day({ date: "2026-09-02", fact_kcal: 1600, is_training_day: true }),
  ]),
  [{ date: "2026-09-02", miss: 400, training: true }],
  "kcal miss inside 10 percent is quiet",
);
