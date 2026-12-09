import {
  buildMissingMaxEntries,
  formatMissingMaxEstimateLine,
} from "./session-missing-maxes";
import type { Exercise } from "./types/core";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const exercise: Exercise = {
  id: "squat",
  user_id: "u",
  name: "Присед",
  short_name: null,
  catalog_exercise_id: null,
  category: "base",
  workout_type: "dynamic",
  unit: "reps",
  weight_step: 2.5,
  formula_preset: "barbell",
  slot: null,
  is_active: true,
  created_at: "",
  updated_at: "",
  archived_at: null,
};

assertEqual(
  buildMissingMaxEntries([exercise], { squat: "102,5" }, {}, {}),
  [{ exercise_id: "squat", max_weight: 102.5 }],
  "typed one-rep max wins",
);
assertEqual(
  buildMissingMaxEntries([exercise], {}, { squat: "100" }, { squat: "5" }),
  [{ exercise_id: "squat", max_weight: 115 }],
  "100x5 estimates 115",
);
assertEqual(
  buildMissingMaxEntries([exercise], {}, { squat: "100" }, { squat: "31" }),
  [],
  "more than 30 reps is not an estimate",
);
assertEqual(
  formatMissingMaxEstimateLine(exercise, { squat: "100" }, { squat: "5" }),
  "≈ 115 кг на раз",
  "estimate line",
);
assertEqual(
  formatMissingMaxEstimateLine(exercise, { squat: "" }, { squat: "5" }),
  null,
  "no weight",
);
