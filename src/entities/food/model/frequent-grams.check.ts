import { buildQuickGramButtons, rankFrequentGrams } from "./frequent-grams";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

assertEqual(
  rankFrequentGrams(
    [
      { date: "2026-10-15", grams: 120 },
      { date: "2026-10-14", grams: 120 },
      { date: "2026-10-13", grams: 60 },
      { date: "2026-10-12", grams: 60 },
      { date: "2026-10-11", grams: 60 },
      { date: "2026-10-15", grams: 137 },
    ],
    "2026-10-15",
  ),
  [60, 120],
  "ranks frequent grams and ignores one-off values",
);

assertEqual(
  rankFrequentGrams(
    [
      { date: "2026-10-15", grams: 80 },
      { date: "2026-10-14", grams: 80 },
      { date: "2026-08-15", grams: 175 },
      { date: "2026-08-14", grams: 175 },
      { date: "2026-08-13", grams: 175 },
    ],
    "2026-10-15",
  ),
  [80, 175],
  "recent habits outrank much older counts",
);

assertEqual(
  buildQuickGramButtons({
    foodGrams: [130, 80],
    userGrams: [80, 60, 100, 180],
  }),
  [
    { grams: 130, frequent: true },
    { grams: 80, frequent: true },
    { grams: 60, frequent: true },
    { grams: 100, frequent: true },
    { grams: 10, frequent: false },
    { grams: 50, frequent: false },
    { grams: 150, frequent: false },
    { grams: 200, frequent: false },
  ],
  "merges per-food and user frequent grams ahead of standard values without duplicates",
);

console.log("frequent grams ok");
