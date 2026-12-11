import assert from "node:assert/strict";

import {
  goalForecastExtension,
  goalForecastLine,
  goalForecastWeeklyKg,
} from "./goal-forecast";

assert(Math.abs(goalForecastWeeklyKg(80, "lose", "normal")) > 0.1);
assert.equal(
  goalForecastWeeklyKg(120, "lose", "fast"),
  -0.7,
  "heavy fast cut caps at WEEKLY_KG_CAP.lose.max",
);
assert.equal(
  goalForecastWeeklyKg(50, "lose", "slow"),
  -0.25,
  "light slow cut floors at WEEKLY_KG_CAP.lose.min",
);
assert.equal(
  goalForecastWeeklyKg(120, "gain", "fast"),
  0.35,
  "heavy fast bulk caps at WEEKLY_KG_CAP.gain.max",
);
const ext = goalForecastExtension(80, "lose", "normal", 4);
assert(ext != null && ext.length === 5);
assert(
  goalForecastLine({ weightKg: 80, goal: "lose", pace: "normal" })?.includes(
    "нед.",
  ),
);

export default Promise.resolve();
