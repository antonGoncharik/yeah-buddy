import {
  categoryAverages,
  hasE1rmSeries,
  metricPoints,
} from "./progress-stats";
import type { ExerciseProgress, ProgressPoint } from "./types/progress";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function point(patch: Partial<ProgressPoint>): ProgressPoint {
  return {
    date: "2026-09-01",
    weight: 80,
    e1rm: null,
    seconds: null,
    tonnage: null,
    circle_tonnage: null,
    body_weight: null,
    relative: null,
    phase_type: null,
    macro_number: null,
    label: "",
    ...patch,
  };
}

function exercise(
  percent: number | null,
  category: ExerciseProgress["category"],
): ExerciseProgress {
  return {
    exercise_id: category,
    name: category,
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
    points: [],
    from_work: true,
  };
}

assertEqual(
  categoryAverages([
    exercise(10, "base"),
    exercise(30, "base"),
    exercise(null, "isolation"),
  ]),
  [{ id: "base", avg_percent: 20 }],
  "a category without a percent is left out",
);

const points = [
  point({ e1rm: 100 }),
  point({ date: "2026-09-08", e1rm: 0, seconds: 20 }),
];
assertEqual(hasE1rmSeries(points), false, "one real estimate is not a series");
assertEqual(
  hasE1rmSeries([point({ e1rm: 100 }), point({ e1rm: 110 })]),
  true,
  "two estimates are a series",
);
assertEqual(
  metricPoints(points, "seconds").length,
  1,
  "seconds drop a blank hold",
);
assertEqual(metricPoints(points, "e1rm").length, 1, "a zero estimate drops");

console.log("progress stats ok");
