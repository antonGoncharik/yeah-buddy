import {
  completeSessionSchema,
  patchSetSchema,
  reorderSessionExercisesSchema,
} from "./session-schema";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const setId = "11111111-1111-4111-8111-111111111111";

assertEqual(
  patchSetSchema.safeParse({ actual_weight: 0 }).success,
  false,
  "zero weight",
);
assertEqual(
  patchSetSchema.safeParse({ actual_reps: 0 }).success,
  false,
  "zero reps",
);
assertEqual(
  patchSetSchema.safeParse({ actual_rir: 11 }).success,
  false,
  "rir 11",
);
assertEqual(
  patchSetSchema.safeParse({ actual_weight: null, actual_rir: null }).success,
  true,
  "null weight and rir",
);
assertEqual(
  patchSetSchema.safeParse({ actual_rir: 10 }).success,
  true,
  "rir 10",
);

assertEqual(
  completeSessionSchema.safeParse({
    sets: [{ id: setId, actual_weight: 80, actual_reps: 5 }],
  }).success,
  true,
  "complete accepts a set id",
);
assertEqual(
  completeSessionSchema.safeParse({ sets: [{ id: "set-1" }] }).success,
  false,
  "complete wants a uuid",
);

assertEqual(
  reorderSessionExercisesSchema.safeParse({ exerciseIds: [] }).success,
  false,
  "reorder needs one id",
);
assertEqual(
  reorderSessionExercisesSchema.safeParse({ exerciseIds: [setId] }).success,
  true,
  "reorder accepts one id",
);

console.log("session schema ok");
