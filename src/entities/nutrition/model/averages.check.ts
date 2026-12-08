import { averageMacros, nutritionHits, splitAverages } from "./averages";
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

assertEqual(averageMacros([]), null, "no days");
assertEqual(
  averageMacros([
    day({ fact_protein: 140, fact_kcal: 1800 }),
    day({ date: "2026-09-02", fact_protein: 160, fact_kcal: 2200 }),
  ]),
  {
    count: 2,
    fact: { protein: 150, fat: 60, carbs: 200, kcal: 2000 },
    target: { protein: 150, fat: 60, carbs: 200, kcal: 2000 },
  },
  "mean of two days",
);

const split = splitAverages([
  day({ fact_protein: 100 }),
  day({ date: "2026-09-02", is_training_day: true, fact_protein: 180 }),
]);
assertEqual(split.rest?.fact.protein, 100, "rest protein");
assertEqual(split.training?.fact.protein, 180, "training protein");
assertEqual(splitAverages([]), { rest: null, training: null }, "empty split");

assertEqual(
  nutritionHits([
    day({ fact_protein: 150, fact_fat: 40, fact_kcal: 2000 }),
    day({
      date: "2026-09-02",
      fact_protein: 100,
      fact_fat: 60,
      fact_kcal: 1600,
      target_carbs: 0,
    }),
  ]),
  {
    proteinHit: 1,
    proteinTotal: 2,
    fatHit: 1,
    fatTotal: 2,
    carbsHit: 1,
    carbsTotal: 1,
    kcalHit: 1,
    kcalTotal: 2,
  },
  "hits ignore a zero target",
);
