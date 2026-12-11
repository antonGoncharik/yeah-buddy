import {
  bodyWeightOnOrBefore,
  bodyWeightWindow,
  carriedBodyWeight,
  formatProteinPerKg,
  formatRelative,
  historyWeightPoints,
  parseBodyWeight,
  parseWaist,
  proteinPerKg,
  relativeStrength,
  weightDelta,
} from "./body-weight";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (actual !== expected) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

assertEqual(parseBodyWeight(82.44), 82.4, "round down .44");
assertEqual(parseBodyWeight(82.45), 82.5, "round .45");
assertEqual(parseBodyWeight(19.9), null, "below min");
assertEqual(parseBodyWeight(400.1), null, "above max");
assertEqual(parseBodyWeight(null), null, "null");
assertEqual(parseWaist(84.44), 84.4, "waist rounds");
assertEqual(parseWaist(39.9), null, "waist below min");
assertEqual(parseWaist(200.1), null, "waist above max");
assertEqual(parseWaist(null), null, "waist null");

const weights = [
  { date: "2026-09-01", weight: 84 },
  { date: "2026-09-04", weight: 82.5 },
  { date: "2026-09-10", weight: 81 },
];

assertEqual(bodyWeightOnOrBefore(weights, "2026-08-31"), null, "before first");
assertEqual(bodyWeightOnOrBefore(weights, "2026-09-01"), 84, "on first");
assertEqual(bodyWeightOnOrBefore(weights, "2026-09-03"), 84, "gap carry");
assertEqual(bodyWeightOnOrBefore(weights, "2026-09-04"), 82.5, "on second");
assertEqual(bodyWeightOnOrBefore(weights, "2026-09-12"), 81, "after last");

const carried = carriedBodyWeight([
  { date: "2026-09-10", body_weight: 81 },
  { date: "2026-09-01", body_weight: 84 },
  { date: "2026-09-02", body_weight: null },
]);
assertEqual(carried.get("2026-09-01"), 84, "logged day");
assertEqual(carried.get("2026-09-02"), 84, "next day carries");
assertEqual(carried.get("2026-09-10"), 81, "later log");

const seeded = carriedBodyWeight(
  [{ date: "2026-09-02", body_weight: null }],
  84,
);
assertEqual(seeded.get("2026-09-02"), 84, "seed carries");

assertEqual(relativeStrength(175, 82.5), 2.12, "bar / body");
assertEqual(
  historyWeightPoints([
    { date: "2026-09-01", body_weight: 84 },
    { date: "2026-09-02", body_weight: null },
    { date: "2026-09-10", body_weight: 81 },
  ]).length,
  2,
  "history skips empty weight",
);
assertEqual(relativeStrength(0, 82), null, "no bar");
assertEqual(proteinPerKg(148.5, 82.5), 1.8, "protein / kg");
assertEqual(proteinPerKg(120, 0), null, "no body");

assertEqual(formatProteinPerKg(1.8), "1,8 г/кг", "protein format");
assertEqual(formatRelative(2.12), "2,12×", "relative format");
assertEqual(formatRelative(2), "2×", "relative integer");
assertEqual(weightDelta(84, 81.2), -2.8, "lost weight");
assertEqual(weightDelta(80, 80), 0, "flat");
assertEqual(weightDelta(null, 80), null, "missing start");

const window = bodyWeightWindow([
  {
    date: "2026-09-01",
    body_weight: 84,
    fact_protein: 168,
    target_protein: 168,
  },
  {
    date: "2026-09-02",
    body_weight: null,
    fact_protein: 168,
    target_protein: 168,
  },
  {
    date: "2026-09-10",
    body_weight: 81,
    fact_protein: 162,
    target_protein: 162,
  },
]);
assertEqual(window?.logged, 2, "logged count");
assertEqual(window?.start, 84, "start");
assertEqual(window?.end, 81, "end");
assertEqual(window?.delta, -3, "delta");
assertEqual(window?.protein_per_kg, 2, "avg g/kg");

const windowFromSeed = bodyWeightWindow(
  [
    {
      date: "2026-09-05",
      body_weight: 81,
      fact_protein: 162,
      target_protein: 162,
    },
  ],
  { seed: 84, from: "2026-09-01" },
);
assertEqual(windowFromSeed?.logged, 1, "seed plus one log");
assertEqual(windowFromSeed?.start, 84, "seed is window start");
assertEqual(windowFromSeed?.end, 81, "log is window end");
assertEqual(windowFromSeed?.delta, -3, "delta uses seed");
assertEqual(windowFromSeed?.protein_per_kg, 2, "g/kg from carried seed");

const carriedOnly = bodyWeightWindow(
  [
    {
      date: "2026-09-05",
      body_weight: null,
      fact_protein: 168,
      target_protein: 168,
    },
  ],
  { seed: 84, from: "2026-09-01" },
);
assertEqual(carriedOnly?.logged, 0, "no new logs");
assertEqual(carriedOnly?.start, 84, "carried start");
assertEqual(carriedOnly?.end, 84, "carried end");
assertEqual(carriedOnly?.delta, 0, "flat carried");
assertEqual(carriedOnly?.protein_per_kg, 2, "g/kg from seed only");

const onFrom = bodyWeightWindow(
  [
    {
      date: "2026-09-01",
      body_weight: 82,
      fact_protein: 164,
      target_protein: 164,
    },
    {
      date: "2026-09-10",
      body_weight: 81,
      fact_protein: 162,
      target_protein: 162,
    },
  ],
  { seed: 84, from: "2026-09-01" },
);
assertEqual(onFrom?.start, 82, "log on from beats seed");
assertEqual(onFrom?.end, 81, "last log");
assertEqual(onFrom?.delta, -1, "in-window only");

const mixedTargets = bodyWeightWindow([
  {
    date: "2026-09-01",
    body_weight: 80,
    fact_protein: 160,
    target_protein: 160,
  },
  {
    date: "2026-09-02",
    body_weight: 80,
    fact_protein: 160,
    target_protein: 0,
  },
]);
assertEqual(
  mixedTargets?.protein_per_kg_target,
  2,
  "zero-target days do not dilute protein_per_kg_target",
);

console.log("body weight ok");
