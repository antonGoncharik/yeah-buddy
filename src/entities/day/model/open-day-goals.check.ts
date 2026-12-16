import { carbsForDay } from "@/entities/nutrition/@x/day/index.server";
import { shiftIsoDate } from "@/shared/lib/calendar";
import {
  applySavedGoalsToOpenDays,
  type OpenDayGoalRow,
  openDayCarbs,
} from "./open-day-goals";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(
      `${label}: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
    );
  }
}

const today = "2026-12-17";
const rest = { protein: 120, fat: 50, carbs: 60 };
const training = { protein: 140, fat: 55, carbs: 200 };

function row(
  date: string,
  patch: Partial<OpenDayGoalRow> = {},
): OpenDayGoalRow {
  return {
    date,
    isTrainingDay: false,
    gymEnabled: true,
    deload: false,
    targetProtein: 120,
    targetFat: 50,
    targetCarbs: 70,
    ...patch,
  };
}

const next = applySavedGoalsToOpenDays({
  today,
  rest,
  training,
  days: [
    row(shiftIsoDate(today, -1)),
    row(today),
    row(shiftIsoDate(today, 1)),
    row(shiftIsoDate(today, 2), {
      isTrainingDay: true,
      targetProtein: 140,
      targetFat: 55,
      targetCarbs: 180,
    }),
    row(shiftIsoDate(today, 3), {
      isTrainingDay: true,
      deload: true,
      targetProtein: 140,
      targetFat: 55,
      targetCarbs: 180,
    }),
    row(shiftIsoDate(today, 4), {
      isTrainingDay: true,
      gymEnabled: false,
      targetProtein: 140,
      targetFat: 55,
      targetCarbs: 180,
    }),
    row(shiftIsoDate(today, 8)),
  ],
});

assertEqual(next[0]?.carbs, 70, "yesterday keeps its saved carb goal");
assertEqual(next[1]?.carbs, 60, "today rest carbs follow the saved goal");
assertEqual(next[2]?.carbs, 60, "an open rest day follows the saved goal");
assertEqual(
  next[3],
  { protein: 140, fat: 55, carbs: 200 },
  "an open training day keeps training macros",
);
assertEqual(
  next[4],
  { protein: 140, fat: 55, carbs: 60 },
  "deload keeps training protein and fat and rest carbs",
);
assertEqual(
  next[5],
  { protein: 120, fat: 50, carbs: 60 },
  "gym off uses rest goals even on a training row",
);
assertEqual(next[6]?.carbs, 70, "a day past the planning window stays put");

assertEqual(
  openDayCarbs({
    dayType: "training",
    restCarbs: 60,
    trainingCarbs: 200,
    deload: false,
  }),
  carbsForDay({
    dayType: "training",
    restCarbs: 60,
    trainingCarbs: 200,
    deload: false,
  }),
  "open-day carbs match the day snapshot rule",
);
assertEqual(
  openDayCarbs({
    dayType: "training",
    restCarbs: 60,
    trainingCarbs: 200,
    deload: true,
  }),
  carbsForDay({
    dayType: "training",
    restCarbs: 60,
    trainingCarbs: 200,
    deload: true,
  }),
  "open-day deload carbs match the day snapshot rule",
);
