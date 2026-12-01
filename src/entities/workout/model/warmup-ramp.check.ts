import assert from "node:assert/strict";
import { buildQuickWarmupRamp } from "./warmup-ramp";

// Heavy barbell bench (100 kg) -> 4 progressive steps starting from empty bar 20 kg
const bench100 = buildQuickWarmupRamp({
  workingWeight: 100,
  weightStep: 2.5,
  preset: "barbell",
  exerciseName: "Жим штанги лёжа",
});
assert.equal(bench100.length, 4, "100 kg barbell gets 4 warmup steps");
assert.equal(bench100[0]?.weight, 20, "starts with empty bar");
assert(
  bench100.every((step, i) =>
    i === 0
      ? step.weight < 100
      : step.weight > bench100[i - 1].weight && step.weight < 100,
  ),
  "strictly ascending below working weight",
);
assert(bench100[1]?.sidePlates != null, "includes Olympic side plates");

// Moderate barbell press (50 kg) -> 3 steps
const press50 = buildQuickWarmupRamp({
  workingWeight: 50,
  weightStep: 2.5,
  preset: "none",
  exerciseName: "Жим штанги стоя",
});
assert.equal(press50.length, 3, "infers barbell from Russian name");
assert.equal(press50[0]?.weight, 20);

// Light isolation or empty bar -> no warmup clutter
const curls = buildQuickWarmupRamp({
  workingWeight: 14,
  weightStep: 2,
  preset: "none",
  exerciseName: "Подъём гантелей на бицепс",
});
assert.equal(curls.length, 0, "light isolation skips ramp");

console.log("warmup ramp ok");
