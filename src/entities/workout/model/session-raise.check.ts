import {
  proposeMaxFromWorkSets,
  proposeSessionMaxRaises,
  raiseMaxConfirmMessage,
} from "./session-raise";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const work = {
  set_type: "work",
  planned_weight: 80,
  actual_weight: 85,
  planned_reps: 5,
  actual_reps: 5,
};

assertEqual(
  proposeMaxFromWorkSets({
    sessionMax: 100,
    step: 2.5,
    sets: [work],
  }),
  105,
  "fact 85x5 vs plan 80x5 raises max",
);

assertEqual(
  proposeMaxFromWorkSets({
    sessionMax: 100,
    step: 2.5,
    sets: [{ ...work, actual_weight: 80, actual_reps: 5 }],
  }),
  null,
  "at plan is not a raise from fact",
);

assertEqual(
  proposeMaxFromWorkSets({
    sessionMax: 100,
    step: 2.5,
    sets: [{ ...work, actual_weight: 85, actual_reps: 2, planned_reps: 5 }],
  }),
  null,
  "heavy weight with low reps is not a raise",
);

assertEqual(
  proposeMaxFromWorkSets({
    sessionMax: 100,
    step: 2.5,
    sets: [{ ...work, actual_weight: 80, actual_reps: 10, planned_reps: 5 }],
  }),
  112.5,
  "extra reps at plan weight raises max",
);

assertEqual(
  proposeMaxFromWorkSets({
    sessionMax: 100,
    step: 2.5,
    sets: [
      {
        set_type: "warmup",
        planned_weight: 60,
        actual_weight: 80,
        planned_reps: null,
        actual_reps: null,
      },
    ],
  }),
  null,
  "warmup does not raise",
);

const exercises = [
  {
    exercise_id: "squat",
    name: "Присед",
    max_weight: 100,
    weight_step: 2.5,
    sets: [
      { ...work, set_type: "work" as const, planned_reps: 5, actual_reps: 5 },
    ],
  },
];

assertEqual(
  proposeSessionMaxRaises({
    inCycle: true,
    feel: "easy",
    currentMaxByExercise: new Map([["squat", 100]]),
    exercises,
  }),
  [],
  "cycle does not take session raises",
);

assertEqual(
  proposeSessionMaxRaises({
    inCycle: false,
    feel: "miss",
    currentMaxByExercise: new Map([["squat", 100]]),
    exercises,
  }),
  [],
  "miss blocks raise",
);

assertEqual(
  proposeSessionMaxRaises({
    inCycle: false,
    feel: null,
    currentMaxByExercise: new Map([["squat", 100]]),
    exercises,
  }),
  [{ exercise_id: "squat", name: "Присед", from_weight: 100, to_weight: 105 }],
  "fact above plan raises without feel",
);

assertEqual(
  proposeSessionMaxRaises({
    inCycle: false,
    feel: "easy",
    currentMaxByExercise: new Map([["squat", 100]]),
    exercises: [
      {
        ...exercises[0],
        sets: [{ ...work, actual_weight: 80 }],
      },
    ],
  }),
  [],
  "easy at plan does not invent a percent",
);

assertEqual(
  proposeSessionMaxRaises({
    inCycle: false,
    feel: "close",
    currentMaxByExercise: new Map([["squat", 105]]),
    exercises,
  }),
  [],
  "already raised current max is skipped",
);

assertEqual(
  raiseMaxConfirmMessage([
    { exercise_id: "squat", name: "Присед", from_weight: 100, to_weight: 105 },
  ]),
  "Поднять максимум: Присед 100 → 105 кг?",
  "one offer confirm",
);

assertEqual(
  raiseMaxConfirmMessage([
    { exercise_id: "squat", name: "Присед", from_weight: 100, to_weight: 105 },
    { exercise_id: "bench", name: "Жим", from_weight: 80, to_weight: 82.5 },
  ]),
  "Поднять максимум: Присед 100 → 105, Жим 80 → 82.5?",
  "several offers confirm",
);

assertEqual(
  proposeMaxFromWorkSets({
    sessionMax: 100,
    step: 2.5,
    sets: [{ ...work, actual_weight: 85, actual_reps: 0, planned_reps: 5 }],
  }),
  null,
  "missed zero-rep set does not raise max",
);

assertEqual(
  proposeMaxFromWorkSets({
    sessionMax: 100,
    step: 2.5,
    sets: [
      {
        set_type: "work",
        planned_weight: 80,
        actual_weight: 85,
        planned_reps: 5,
        actual_reps: 5,
        planned_rir: 2,
        actual_rir: null,
      },
    ],
  }),
  null,
  "changing weight without actual_rir does not invent planned_rir",
);

console.log("session raise ok");
