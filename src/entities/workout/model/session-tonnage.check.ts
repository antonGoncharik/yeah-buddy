import { circleTonnageByRound, workTonnage } from "./session-tonnage";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(
  workTonnage([
    {
      set_type: "warmup",
      actual_weight: 60,
      planned_weight: 60,
      actual_reps: 10,
      planned_reps: 10,
    },
    {
      set_type: "work",
      actual_weight: null,
      planned_weight: 100,
      actual_reps: null,
      planned_reps: 5,
    },
    {
      set_type: "work",
      actual_weight: 0,
      planned_weight: 100,
      actual_reps: 5,
      planned_reps: 5,
    },
  ]),
  500,
  "warmup and an empty work set stay out",
);
assertEqual(
  workTonnage([
    {
      actual_weight: null,
      planned_weight: null,
      actual_reps: null,
      planned_reps: null,
    },
  ]),
  null,
  "nothing counted",
);
assertEqual(
  circleTonnageByRound(
    [
      { sessionIndex: 0, exerciseId: "squat", tonnage: 1000 },
      { sessionIndex: 1, exerciseId: "squat", tonnage: 500 },
      { sessionIndex: 2, exerciseId: "squat", tonnage: null },
      { sessionIndex: 2, exerciseId: "bench", tonnage: 400 },
    ],
    2,
  ),
  [1500, 1500, null, 400],
  "same exercise in one round shares the sum",
);
