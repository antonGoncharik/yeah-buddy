import {
  mapSessionExercise,
  mapWorkoutSet,
  parseWorkoutSession,
} from "./map-session";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(parseWorkoutSession(null), null, "no session");
assertEqual(
  parseWorkoutSession({ user_id: "u" }),
  null,
  "a session needs an id",
);

const session = parseWorkoutSession({
  id: "s1",
  user_id: "u",
  session_date: "2026-09-11T18:00:00Z",
  workout_type: "static",
  status: "done",
  feel: "easy",
  created_at: "",
});
assertEqual(session?.session_date, "2026-09-11", "the date keeps the day");
assertEqual(session?.workout_type, "static", "static stays");
assertEqual(session?.status, "planned", "an unknown status is planned");
assertEqual(session?.feel, "easy", "easy stays");

const exercise = mapSessionExercise({
  id: "se",
  max_weight: 0,
  intensity: "heavy",
  track_step: -1,
  superset_group: 2,
});
assertEqual(exercise.max_weight, null, "a zero max drops");
assertEqual(exercise.intensity, "heavy", "heavy stays");
assertEqual(exercise.track_step, null, "a negative step drops");
assertEqual(exercise.superset_group, 2, "a superset stays");

const set = mapWorkoutSet({
  id: "set",
  set_type: "drop",
  set_number: "3",
  logged: "yes",
  is_completed: 1,
});
assertEqual(set.set_type, "warmup", "an unknown set is a warmup");
assertEqual(set.set_number, 3, "a numeric string is a number");
assertEqual(set.logged, false, "logged is only true");
assertEqual(set.is_completed, true, "a truthy flag is completed");

console.log("map session ok");
