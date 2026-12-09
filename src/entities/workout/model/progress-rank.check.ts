import {
  exercisesForProgressSummary,
  rankExerciseProgress,
} from "./progress-rank";
import type { ExerciseProgress } from "./types/progress";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function item(
  id: string,
  percent: number | null,
  category: ExerciseProgress["category"],
  date: string,
): ExerciseProgress {
  return {
    exercise_id: id,
    name: id,
    category,
    current_weight: null,
    start_weight: null,
    delta: null,
    percent,
    current_relative: null,
    start_relative: null,
    relative_percent: null,
    current_tonnage: null,
    start_tonnage: null,
    tonnage_delta: null,
    tonnage_percent: null,
    points: [
      {
        date,
        weight: 1,
        e1rm: null,
        seconds: null,
        tonnage: null,
        circle_tonnage: null,
        body_weight: null,
        relative: null,
        phase_type: null,
        macro_number: null,
        label: "",
      },
    ],
    from_work: true,
  };
}

const ranked = rankExerciseProgress(
  [
    item("late", 0, "base", "2026-09-10"),
    item("iso", 10, "isolation", "2026-09-01"),
    item("base", 10, "base", "2026-09-01"),
    item("program", 0, "isolation", "2026-09-01"),
  ],
  ["program"],
);
assertEqual(
  ranked.map((row) => row.exercise_id),
  ["base", "iso", "program", "late"],
  "bigger move, then program, then base, then newer",
);
assertEqual(
  exercisesForProgressSummary(ranked, "isolation", true).map(
    (row) => row.exercise_id,
  ),
  ["iso", "program"],
  "isolation filter",
);
assertEqual(
  exercisesForProgressSummary(ranked, "base", false),
  ranked,
  "one category ignores the filter",
);
