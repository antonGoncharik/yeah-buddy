import { proteinPerKgStats } from "./protein-per-kg";
import type { DayHistoryRow } from "./types";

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
    target_protein: 160,
    target_fat: 0,
    target_carbs: 0,
    target_kcal: 0,
    body_weight: null,
    waist_cm: null,
    caught_up: false,
    fact_protein: 160,
    fact_fat: 0,
    fact_carbs: 0,
    fact_kcal: 0,
    ...patch,
  };
}

assertEqual(proteinPerKgStats([day({})]), null, "no weigh-in");
assertEqual(
  proteinPerKgStats([
    day({ body_weight: 80, fact_protein: 160 }),
    day({ date: "2026-09-02", fact_protein: 80 }),
  ]),
  { count: 2, fact: 1.5, target: 2 },
  "carries yesterday's weight",
);
assertEqual(
  proteinPerKgStats([day({ fact_protein: 80 })], 80),
  { count: 1, fact: 1, target: 2 },
  "seed weight covers a gap",
);
