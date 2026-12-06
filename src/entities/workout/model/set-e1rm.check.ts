import { readSessionDetail } from "./session-payload";
import {
  historicalLiftMax,
  liveSetMaxBadge,
  visibleWorkLoad,
} from "./set-e1rm";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(
  historicalLiftMax(110, 100),
  110,
  "logged estimate can sit above the plan max",
);
assertEqual(historicalLiftMax(null, 100), 100, "plan max is enough on its own");
assertEqual(historicalLiftMax(null, null), null, "nothing known yet");
assertEqual(historicalLiftMax(0, 80), 80, "a zero estimate is not a max");

assertEqual(
  liveSetMaxBadge({
    setType: "work",
    weight: 90,
    reps: 5,
    rir: 0,
    historicalMax: 100,
  }),
  105,
  "90×5 estimates above 100",
);
assertEqual(
  liveSetMaxBadge({
    setType: "work",
    weight: 80,
    reps: 5,
    rir: 0,
    historicalMax: 100,
  }),
  null,
  "80×5 stays under 100",
);
assertEqual(
  liveSetMaxBadge({
    setType: "work",
    weight: 100,
    reps: 1,
    rir: null,
    historicalMax: 100,
  }),
  null,
  "matching the known max is not new",
);
assertEqual(
  liveSetMaxBadge({
    setType: "warmup",
    weight: 200,
    reps: 1,
    rir: 0,
    historicalMax: 100,
  }),
  null,
  "a warmup is not a new max",
);
assertEqual(
  liveSetMaxBadge({
    setType: "work",
    weight: 90,
    reps: 5,
    rir: 0,
    historicalMax: null,
  }),
  null,
  "the first time is not a new max",
);
assertEqual(
  liveSetMaxBadge({
    setType: "work",
    weight: 80,
    reps: 5,
    rir: 2,
    historicalMax: 95,
  }),
  98.7,
  "reserve reps raise the estimate",
);
assertEqual(
  liveSetMaxBadge({
    setType: "work",
    weight: 90,
    reps: null,
    rir: 0,
    historicalMax: 80,
  }),
  null,
  "weight without reps is not an estimate",
);

const planned = {
  planned_weight: 80,
  planned_reps: 5,
  planned_rir: 2,
  actual_weight: null,
  actual_reps: null,
  actual_rir: null,
};
assertEqual(
  visibleWorkLoad(planned, {
    weight: "90",
    reps: "3",
    seconds: "",
    rir: "",
  }),
  { weight: 90, reps: 3, rir: 2 },
  "an open draft keeps the planned reserve until it is changed",
);
assertEqual(
  visibleWorkLoad(planned, {
    weight: "90",
    reps: "3",
    seconds: "",
    rir: "1",
  }),
  { weight: 90, reps: 3, rir: 1 },
  "a typed reserve replaces the plan",
);
assertEqual(
  visibleWorkLoad(
    { ...planned, actual_weight: 85, actual_reps: 4, actual_rir: 1 },
    undefined,
  ),
  { weight: 85, reps: 4, rir: 1 },
  "without a draft the logged set is what counts",
);

const detail = readSessionDetail({
  session: {
    id: "s",
    user_id: "u",
    session_date: "2026-09-01",
    workout_type: "dynamic",
    status: "planned",
    created_at: "",
  },
  beats: {
    body_weight: null,
    peaks: [
      {
        exercise_id: "ex",
        prior_peak: 100,
        prior_on: "2026-08-01",
        prior_e1rm: 112.5,
      },
      { exercise_id: "old", prior_peak: 80, prior_on: "2026-08-01" },
    ],
  },
});
assertEqual(
  detail?.beats?.peaks.map((row) => [row.exercise_id, row.prior_e1rm]),
  [
    ["ex", 112.5],
    ["old", null],
  ],
  "a cached session without an estimate still reads",
);

console.log("set e1rm ok");
