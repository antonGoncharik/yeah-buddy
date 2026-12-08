import {
  exerciseMatchesCatalogSearch,
  filterExercisesForCatalogBrowse,
} from "./exercise-catalog-browse";
import type { ExerciseWithMax } from "./types/core";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function exercise(
  id: string,
  name: string,
  patch: Partial<ExerciseWithMax> = {},
): ExerciseWithMax {
  return {
    id,
    user_id: "u",
    name,
    short_name: null,
    catalog_exercise_id: null,
    category: "isolation",
    workout_type: "dynamic",
    unit: "reps",
    weight_step: 2.5,
    formula_preset: "none",
    slot: null,
    is_active: true,
    created_at: "",
    updated_at: "",
    archived_at: null,
    current_max: null,
    max_history: [],
    track: null,
    ...patch,
  };
}

const archived = exercise("old", "Старый жим", { is_active: false });
const plain = exercise("row", "Тяга");
const known = exercise("bench", "Жим", {
  current_max: {
    id: "m",
    user_id: "u",
    exercise_id: "bench",
    max_weight: 100,
    source: "manual",
    achieved_at: "2026-09-01",
    phase_id: null,
    workout_session_id: null,
    created_at: "",
  },
});

assertEqual(
  filterExercisesForCatalogBrowse([archived, plain, known], "").map(
    (item) => item.id,
  ),
  ["bench", "row"],
  "browse hides archived and puts a max first",
);
assertEqual(
  filterExercisesForCatalogBrowse([archived, plain], "старый").map(
    (item) => item.id,
  ),
  ["old"],
  "search includes archived",
);
assertEqual(
  exerciseMatchesCatalogSearch(plain, ""),
  true,
  "empty search matches",
);
