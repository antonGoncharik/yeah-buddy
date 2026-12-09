import { DEFAULT_WORKOUT_FORMULAS } from "./default-formulas";
import { cloneFormulas, isPhaseType, isWorkoutKind } from "./formula-guards";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const copy = cloneFormulas(DEFAULT_WORKOUT_FORMULAS);
copy.dynamic.base.work[0] = { percent: 1, reps: 1, seconds: null };
assertEqual(
  copy.dynamic.base.work[0]?.percent ===
    DEFAULT_WORKOUT_FORMULAS.dynamic.base.work[0]?.percent,
  false,
  "clone does not share the plan",
);
assertEqual(isWorkoutKind("dynamic"), true, "dynamic");
assertEqual(isWorkoutKind("cardio"), false, "not a kind");
assertEqual(isPhaseType("  "), false, "blank phase");
assertEqual(isPhaseType("x".repeat(41)), false, "long phase");
assertEqual(isPhaseType("Разгон"), true, "named phase");
