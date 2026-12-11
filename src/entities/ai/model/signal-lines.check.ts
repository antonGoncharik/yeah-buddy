import { gymSignalLines } from "./signal-gym";
import { maxesSignalLines } from "./signal-maxes";
import { nutritionSignalLines } from "./signal-nutrition";
import type { ReviewMaxRow, ReviewWeight } from "./types";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const weight: ReviewWeight = {
  logged: 0,
  start: null,
  end: null,
  delta: null,
  protein_per_kg: null,
  protein_per_kg_target: null,
};

assertEqual(
  nutritionSignalLines({
    days: [],
    rest: null,
    training: null,
    proteinHit: 2,
    proteinTotal: 3,
    kcalHit: 1,
    kcalTotal: 2,
    weight,
    foods: [],
  }),
  ["Белок в цели (≥95%): 2 из 3 дней."],
  "protein line waits for three days, calories for three too",
);

const max = (name: string, percent: number): ReviewMaxRow => ({
  name,
  category: "База",
  percent,
  relative_percent: null,
  delta: null,
  start: percent > 1 ? 100 : null,
  current: percent > 1 ? 110 : null,
  start_relative: null,
  current_relative: null,
  tonnage_percent: null,
});

assertEqual(
  maxesSignalLines({
    weight,
    maxes: { grown: [max("Жим", 6)], stalled: [max("Тяга", 0)] },
    gym: { feels: { easy: 2, close: 0, miss: 0 } },
  }),
  [
    "Выросли: Жим +6% (100 → 110 кг).",
    "Без роста: Тяга.",
    "Легко 2, без роста: Тяга.",
  ],
  "grown, stalled, and easy",
);

assertEqual(
  gymSignalLines({
    gym: {
      completed: 2,
      skipped: 1,
      planHit: 8,
      planTotal: 10,
      asPlanned: 1,
      templates: [{ name: "Жим", count: 2 }],
      weak: ["Тяга"],
      gapDays: 4,
    },
    phase: {
      macro: null,
      phase: null,
      phases: [],
      maxes: [],
      planned_cycle: [],
      phase_circle: null,
      last_recap: null,
    },
  }),
  [
    "Зал: 2 тренировки, 1 как план, не слабее плана 8 из 10.",
    "Дыра в зале: 4 дн.",
    "Пропусков: 1.",
    "Тренировки: Жим · 2.",
    "Слабее плана: Тяга.",
  ],
  "gym summary without a cycle",
);
