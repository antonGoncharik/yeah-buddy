import assert from "node:assert/strict";

import type {
  Exercise,
  SessionDetail,
  SessionExerciseDetail,
  WorkoutSession,
  WorkoutSet,
} from "@/entities/workout";
import { prExerciseNames, prPushLine } from "./pr-push";

assert.equal(prPushLine([]), null);
assert.equal(
  prPushLine(["присед"]),
  "🏆 Новый рекорд в «присед». Карточку можно отправить из дневника.",
);
assert.equal(prPushLine(["жим", "тяга"]), "Новые рекорды: жим, тяга.");
assert.equal(prPushLine(["а", "б", "в", "г"]), "Новые рекорды: а, б, в.");

const session: WorkoutSession = {
  id: "s1",
  user_id: "u",
  session_date: "2026-09-19",
  macro_cycle_id: null,
  phase_id: null,
  workout_type: "dynamic",
  template_id: null,
  status: "completed",
  note: null,
  feel: null,
  created_at: "",
};

function exercise(
  id: string,
  name: string,
  shortName: string | null,
): Exercise {
  return {
    id,
    user_id: "u",
    name,
    short_name: shortName,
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
}

function workSet(
  id: string,
  actualWeight: number,
  setType: "work" | "warmup",
): WorkoutSet {
  return {
    id,
    user_id: "u",
    session_exercise_id: id,
    set_type: setType,
    set_number: 1,
    planned_weight: 100,
    planned_reps: 5,
    planned_reps_to: null,
    planned_seconds: null,
    planned_rir: null,
    actual_weight: actualWeight,
    actual_reps: 5,
    actual_seconds: null,
    actual_rir: null,
    is_completed: true,
    logged: true,
    created_at: "",
  };
}

function row(
  id: string,
  name: string,
  shortName: string | null,
  sets: WorkoutSet[],
): SessionExerciseDetail {
  return {
    id,
    user_id: "u",
    session_id: "s1",
    exercise_id: id,
    sort_order: 1,
    max_weight: 100,
    intensity: null,
    note: null,
    track_id: null,
    track_step: null,
    created_at: "",
    exercise: exercise(id, name, shortName),
    sets,
    previous: {
      weight: 100,
      reps: 5,
      seconds: null,
      rir: null,
      feel: null,
      same_phase: true,
      hold: false,
    },
    load_hint: false,
  };
}

const detail: SessionDetail = {
  session,
  template: null,
  phase: null,
  exercises: [
    row("bench", "Жим лёжа", "жим", [
      workSet("warm", 200, "warmup"),
      workSet("work", 110, "work"),
    ]),
    row("row", "Тяга", null, [workSet("row-set", 100, "work")]),
  ],
  missing_maxes: [],
  missing_tracks: [],
  tracks: [],
  raise_offers: [],
  beats: null,
};

assert.deepEqual(prExerciseNames(detail), ["жим"]);

export default Promise.resolve();
