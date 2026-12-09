import {
  formatGymGap,
  formatWeekRate,
  gymGapDays,
  isWorkoutHistoryRange,
  pluralWorkouts,
} from "./history-stats";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

assertEqual(isWorkoutHistoryRange(14), true, "14 days is a history window");
assertEqual(isWorkoutHistoryRange(30), true, "30 days is a history window");
assertEqual(isWorkoutHistoryRange(7), false, "7 days is not a history window");
assertEqual(
  gymGapDays("2026-09-01", "2026-09-14", []),
  0,
  "no sessions is not a gap line",
);
assertEqual(
  formatGymGap("2026-09-01", "2026-09-04", ["2026-09-01", "2026-09-03"]),
  null,
  "a short hole stays quiet",
);
assertEqual(pluralWorkouts(11), "тренировок", "11 workouts");
assertEqual(pluralWorkouts(21), "тренировка", "21 workouts");
assertEqual(pluralWorkouts(22), "тренировки", "22 workouts");
assertEqual(formatWeekRate(2.5), "2,5", "a week rate uses a comma");
assertEqual(formatWeekRate(3), "3", "a whole week rate stays whole");

console.log("history stats ok");
