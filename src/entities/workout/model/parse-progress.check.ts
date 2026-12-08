import {
  parseMacroRecap,
  parseStrengthProgress,
  parseTransitionPreview,
} from "./parse-progress";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(
  parseMacroRecap({ macro_id: "m1" }),
  null,
  "a recap needs both phases",
);

const recap = parseMacroRecap({
  macro_id: "m1",
  number: 2,
  from_phase: "base",
  to_phase: "peak",
  gains: [
    { exercise_id: "bench", name: "Жим", start_weight: 100, end_weight: 110 },
  ],
  grown_count: 1,
});
assertEqual(recap?.from_phase, "base", "from phase");
assertEqual(recap?.gains[0]?.end_weight, 110, "gain end weight");
assertEqual(recap?.grown_count, 1, "grown count");

const preview = parseTransitionPreview({
  preview: {
    from_phase: "base",
    to_phase: "peak",
    increase_percent: -3,
    kg_increase: 0,
    maxes: [
      {
        exercise_id: "bench",
        name: "Жим",
        current_weight: 100,
        proposed_weight: 102.5,
      },
    ],
  },
});
assertEqual(preview?.increase_percent, 0, "a negative percent does not apply");
assertEqual(preview?.kg_increase, 0, "zero kilograms stay zero");
assertEqual(preview?.maxes[0]?.proposed_weight, 102.5, "proposed weight stays");

assertEqual(
  parseTransitionPreview({ preview: { from_phase: "" } }),
  null,
  "a blank phase drops",
);

const progress = parseStrengthProgress({
  grown_count: 1,
  exercises: [
    {
      exercise_id: "bench",
      name: "Жим",
      category: "isolation",
      current_weight: 100,
      points: [{ date: "2026-09-01", weight: 100 }],
    },
  ],
  weights: [
    { date: "2026-09-01", weight: 80 },
    { date: "2026-09-02", weight: 0 },
    { date: "2026-09-03", weight: -1 },
  ],
  sessions: [{ date: "2026-09-01", feel: "easy" }, { feel: "easy" }],
});

assertEqual(progress?.exercises[0]?.category, "isolation", "isolation stays");
assertEqual(
  progress?.exercises[0]?.current_weight,
  100,
  "current weight stays",
);
assertEqual(
  progress?.weights,
  [{ date: "2026-09-01", weight: 80 }],
  "a bad weigh-in drops",
);
assertEqual(progress?.sessions.length, 1, "a session needs a date");
assertEqual(progress?.grown_count, 1, "grown count on the chart");

console.log("parse progress ok");
