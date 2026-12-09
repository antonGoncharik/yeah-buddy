import {
  toCategory,
  toCycleStatus,
  toExerciseSlot,
  toGlobalMaxSource,
  toMaxSource,
  toPhaseType,
  toSessionFeel,
  toSessionStatus,
  toSlotIntensity,
  toUnit,
  toWorkoutKind,
  toWorkoutType,
} from "./map-enums";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(toCategory("isolation"), "isolation", "isolation stays");
assertEqual(toCategory("nope"), "base", "an unknown category is base");
assertEqual(toWorkoutType("both"), "both", "both stays");
assertEqual(toWorkoutType("static"), "static", "static stays");
assertEqual(toWorkoutType(""), "dynamic", "an unknown workout type is dynamic");
assertEqual(toUnit("seconds"), "seconds", "seconds stay");
assertEqual(toUnit("kg"), "reps", "an unknown unit is reps");
assertEqual(toExerciseSlot("b"), "b", "slot b");
assertEqual(toExerciseSlot("d"), null, "an unknown slot drops");
assertEqual(toWorkoutKind("static"), "static", "static kind");
assertEqual(toWorkoutKind("both"), "dynamic", "both is a dynamic session");
assertEqual(toSessionStatus("skipped"), "skipped", "skipped stays");
assertEqual(toSessionStatus("done"), "planned", "an unknown status is planned");
assertEqual(toSessionFeel("close"), "close", "close stays");
assertEqual(toSessionFeel(""), null, "an empty feel drops");
assertEqual(toSlotIntensity("light"), "light", "light stays");
assertEqual(toSlotIntensity("hard"), null, "an unknown intensity drops");
assertEqual(toCycleStatus("completed"), "completed", "completed cycle");
assertEqual(toCycleStatus("paused"), "current", "an unknown cycle is current");
assertEqual(toPhaseType("peak"), "peak", "a named phase stays");
assertEqual(toPhaseType(""), "ramp", "a blank phase is ramp");
assertEqual(toMaxSource("manual"), "manual", "manual max");
assertEqual(toMaxSource("guess"), "auto", "an unknown max source is auto");
assertEqual(toGlobalMaxSource("estimate"), "estimate", "estimate stays");
assertEqual(toGlobalMaxSource("session"), "session", "session stays");
assertEqual(
  toGlobalMaxSource("auto"),
  "manual",
  "an unknown global source is manual",
);

console.log("map enums ok");
