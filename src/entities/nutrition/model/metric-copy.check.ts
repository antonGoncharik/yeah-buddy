import { metricFact, metricTarget, pluralDays } from "./metric-copy";
import type { DayHistoryRow } from "./types";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const row: DayHistoryRow = {
  date: "2026-09-01",
  is_training_day: false,
  target_protein: 150,
  target_fat: 60,
  target_carbs: 200,
  target_kcal: 2000,
  body_weight: null,
  waist_cm: null,
  caught_up: false,
  fact_protein: 140,
  fact_fat: 55,
  fact_carbs: 180,
  fact_kcal: 1900,
};

assertEqual(metricFact(row, "protein"), 140, "fact protein");
assertEqual(metricTarget(row, "kcal"), 2000, "target kcal");
assertEqual(metricFact(row, "fat"), 55, "fact fat");
assertEqual(metricTarget(row, "carbs"), 200, "target carbs");
assertEqual(
  [1, 2, 5, 11, 21, 22].map(pluralDays),
  ["день", "дня", "дней", "дней", "день", "дня"],
  "russian day plural",
);
