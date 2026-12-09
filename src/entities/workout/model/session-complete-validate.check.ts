import {
  resolveSetActuals,
  validateSessionBeforeComplete,
} from "./session-complete-validate";
import type { Exercise } from "./types/core";
import type {
  SessionDetail,
  SessionExerciseDetail,
  WorkoutSession,
  WorkoutSet,
} from "./types/session";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function messageOf(run: () => void): string | null {
  try {
    run();
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

const session: WorkoutSession = {
  id: "s1",
  user_id: "u",
  session_date: "2026-09-19",
  macro_cycle_id: null,
  phase_id: null,
  workout_type: "dynamic",
  template_id: null,
  status: "planned",
  note: null,
  feel: null,
  created_at: "",
};

const exercise: Exercise = {
  id: "ex1",
  user_id: "u",
  name: "Bench",
  short_name: "Жим",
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

function workSet(patch: Partial<WorkoutSet> = {}): WorkoutSet {
  return {
    id: "set-1",
    user_id: "u",
    session_exercise_id: "se1",
    set_type: "work",
    set_number: 1,
    planned_weight: 80,
    planned_reps: 5,
    planned_reps_to: null,
    planned_seconds: null,
    planned_rir: null,
    actual_weight: null,
    actual_reps: null,
    actual_seconds: null,
    actual_rir: null,
    is_completed: false,
    logged: false,
    created_at: "",
    ...patch,
  };
}

function detailOf(set: WorkoutSet): SessionDetail {
  const row: SessionExerciseDetail = {
    id: "se1",
    user_id: "u",
    session_id: "s1",
    exercise_id: "ex1",
    sort_order: 1,
    max_weight: 100,
    intensity: null,
    note: null,
    track_id: null,
    track_step: null,
    created_at: "",
    exercise,
    sets: [set],
    previous: null,
    load_hint: false,
  };
  return {
    session,
    template: null,
    phase: null,
    exercises: [row],
    missing_maxes: [],
    missing_tracks: [],
    tracks: [],
    raise_offers: [],
    beats: null,
  };
}

assertEqual(
  messageOf(() =>
    validateSessionBeforeComplete(
      detailOf(workSet({ planned_weight: null, planned_reps: null })),
    ),
  ),
  null,
  "an untouched empty work set is skipped",
);
assertEqual(
  messageOf(() =>
    validateSessionBeforeComplete(detailOf(workSet({ planned_weight: 0 }))),
  ),
  null,
  "a planned zero is skipped",
);

const missingReps = messageOf(() =>
  validateSessionBeforeComplete(detailOf(workSet({ planned_reps: null }))),
);
assertEqual(
  missingReps?.includes("напиши повторы") === true,
  true,
  "planned weight without reps asks for reps",
);

assertEqual(
  messageOf(() =>
    validateSessionBeforeComplete(detailOf(workSet({ planned_reps: null })), {
      sets: [{ id: "set-1", actual_reps: 5 }],
    }),
  ),
  null,
  "typed reps pass",
);

const missingSeconds = messageOf(() =>
  validateSessionBeforeComplete(
    detailOf(
      workSet({
        planned_reps: null,
        planned_seconds: 30,
      }),
    ),
    { sets: [{ id: "set-1", actual_seconds: null }] },
  ),
);
assertEqual(
  missingSeconds?.includes("напиши секунды") === true,
  true,
  "a hold without seconds asks for seconds",
);

assertEqual(
  messageOf(() =>
    validateSessionBeforeComplete(
      detailOf(
        workSet({
          set_type: "warmup",
          planned_weight: 40,
          planned_reps: null,
        }),
      ),
    ),
  ),
  null,
  "a warmup with planned weight does not need reps",
);

const missingTest = messageOf(() =>
  validateSessionBeforeComplete(detailOf(workSet()), {}, { requireTest: true }),
);
assertEqual(
  missingTest?.includes("запиши тест") === true,
  true,
  "a required test must be logged",
);

const zeroWeight = messageOf(() =>
  validateSessionBeforeComplete(detailOf(workSet()), {
    sets: [{ id: "set-1", actual_weight: 0, actual_reps: 5 }],
  }),
);
assertEqual(
  zeroWeight?.includes("напиши фактический вес") === true,
  true,
  "an explicit zero does not count as the planned weight",
);

const resolved = resolveSetActuals(
  workSet({ planned_rir: 2, actual_rir: null }),
  {
    id: "set-1",
    actual_reps: 4,
  },
);
assertEqual(resolved.actual_reps, 4, "an override wins");
assertEqual(resolved.actual_weight, 80, "weight falls back to the plan");
assertEqual(resolved.actual_rir, null, "rir does not fall back to the plan");

const logged = resolveSetActuals(
  workSet({ actual_weight: 82.5, actual_reps: 3, actual_rir: 1 }),
  undefined,
);
assertEqual(logged.actual_weight, 82.5, "a logged weight stays");
assertEqual(logged.actual_rir, 1, "a logged reserve stays");

console.log("session complete validate ok");
