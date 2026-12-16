import type { DayType } from "@/entities/nutrition/@x/day";
import { shiftIsoDate } from "@/shared/lib/calendar";
import { WRITABLE_DAY_LOOKAHEAD } from "./dates";

export type OpenDayGoalMacros = {
  protein: number;
  fat: number;
  carbs: number;
};

/** Same carb rule as `carbsForDay`, without the server settings import. */
export function openDayCarbs(input: {
  dayType: DayType;
  restCarbs: number;
  trainingCarbs: number;
  deload: boolean;
}): number {
  if (input.dayType === "rest" || input.deload) {
    return input.restCarbs;
  }
  return input.trainingCarbs;
}

export function targetsForOpenDay(input: {
  dayType: DayType;
  deload: boolean;
  rest: OpenDayGoalMacros;
  training: OpenDayGoalMacros;
}): OpenDayGoalMacros {
  const source = input.dayType === "training" ? input.training : input.rest;
  return {
    protein: source.protein,
    fat: source.fat,
    carbs: openDayCarbs({
      dayType: input.dayType,
      restCarbs: input.rest.carbs,
      trainingCarbs: input.training.carbs,
      deload: input.deload,
    }),
  };
}

/** Today through the planning window. Yesterday and older stay snapshotted. */
export function dayFollowsSavedGoals(date: string, today: string): boolean {
  return date >= today && date <= shiftIsoDate(today, WRITABLE_DAY_LOOKAHEAD);
}

export type OpenDayGoalRow = {
  date: string;
  isTrainingDay: boolean;
  gymEnabled: boolean;
  deload: boolean;
  targetProtein: number;
  targetFat: number;
  targetCarbs: number;
};

export function applySavedGoalsToOpenDays(input: {
  today: string;
  rest: OpenDayGoalMacros;
  training: OpenDayGoalMacros;
  days: readonly OpenDayGoalRow[];
}): OpenDayGoalMacros[] {
  return input.days.map((day) => {
    if (!dayFollowsSavedGoals(day.date, input.today)) {
      return {
        protein: day.targetProtein,
        fat: day.targetFat,
        carbs: day.targetCarbs,
      };
    }
    const dayType: DayType =
      day.isTrainingDay && day.gymEnabled ? "training" : "rest";
    return targetsForOpenDay({
      dayType,
      deload: dayType === "training" && day.deload,
      rest: input.rest,
      training: input.training,
    });
  });
}
