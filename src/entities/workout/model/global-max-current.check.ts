import { pickCurrentMax, resolveAchievedAt } from "./global-max-current";
import type { GlobalMax } from "./types/core";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function row(patch: Partial<GlobalMax>): GlobalMax {
  return {
    id: "m",
    user_id: "u",
    exercise_id: "e",
    max_weight: 100,
    source: "manual",
    achieved_at: "2026-09-01",
    phase_id: null,
    workout_session_id: null,
    created_at: "2026-09-01T00:00:00.000Z",
    ...patch,
  };
}

assertEqual(pickCurrentMax([]), null, "no history");
assertEqual(
  pickCurrentMax([
    row({ id: "old", max_weight: 90, achieved_at: "2026-09-10" }),
    row({
      id: "light-later",
      max_weight: 100,
      achieved_at: "2026-09-01",
      created_at: "2026-09-02T00:00:00.000Z",
    }),
    row({
      id: "heavy",
      max_weight: 100,
      achieved_at: "2026-09-01",
      created_at: "2026-09-03T00:00:00.000Z",
    }),
    row({ id: "later", max_weight: 100, achieved_at: "2026-09-05" }),
  ])?.id,
  "later",
  "heavier, then later day, then later write",
);
assertEqual(
  resolveAchievedAt("2026-02-31", "2026-09-11"),
  "2026-09-11",
  "bad date uses today",
);
assertEqual(
  resolveAchievedAt("2026-09-01", "2026-09-11"),
  "2026-09-01",
  "keeps a real date",
);
