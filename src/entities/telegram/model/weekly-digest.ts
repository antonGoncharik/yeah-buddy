import { getReviewSnapshot } from "@/entities/ai/@x/telegram/index.server";

import {
  formatSignedBodyWeight,
  shiftIsoDate,
} from "@/entities/day/@x/telegram";
import { macroInGoal } from "@/entities/nutrition/@x/telegram";
import { pluralWorkouts } from "@/entities/workout/@x/telegram";

export function weeklyDigestText(input: {
  proteinHit: number;
  proteinDays: number;
  fatHit?: number;
  fatDays?: number;
  carbsHit?: number;
  carbsDays?: number;
  gymSessions: number;
  /** Completed sessions the week before, for a like-for-like comparison. */
  gymPrevious: number | null;
  /** This week's average minus last week's, when both weeks have weigh-ins. */
  weightDelta: number | null;
  /** New bar records inside the week. */
  records: number;
}): string {
  const macros = [
    input.proteinDays > 0
      ? `белок ${input.proteinHit}/${input.proteinDays}`
      : "белок —",
    (input.fatDays ?? 0) > 0
      ? `жир ${input.fatHit ?? 0}/${input.fatDays}`
      : null,
    (input.carbsDays ?? 0) > 0
      ? `углеводы ${input.carbsHit ?? 0}/${input.carbsDays}`
      : null,
  ]
    .filter((part) => part != null)
    .join(", ");
  const gym = `зал ${input.gymSessions} ${pluralWorkouts(input.gymSessions)}`;
  const gymCompare =
    input.gymPrevious != null && input.gymPrevious !== input.gymSessions
      ? ` (на прошлой неделе ${input.gymPrevious})`
      : "";
  const weight =
    input.weightDelta != null && Math.abs(input.weightDelta) >= 0.05
      ? `, вес ${formatSignedBodyWeight(input.weightDelta)} кг к прошлой неделе`
      : "";
  const records =
    input.records > 0
      ? `, ${input.records} ${input.records === 1 ? "рекорд" : "рекорда"}`
      : "";
  return `📅 Неделя: ${macros}, ${gym}${gymCompare}${weight}${records}`;
}

export async function buildWeeklyDigestForUser(
  userId: string,
  anchorDate: string,
): Promise<string | null> {
  const to = shiftIsoDate(anchorDate, -1);
  const from = shiftIsoDate(anchorDate, -7);
  const priorFrom = shiftIsoDate(anchorDate, -14);
  const snapshot = await getReviewSnapshot(userId, 14, to);
  if (snapshot.brief.coverage === "empty") {
    return null;
  }

  const days = snapshot.brief.nutrition.days.filter(
    (day) => day.date >= from && day.date <= to,
  );
  let proteinHit = 0;
  let proteinDays = 0;
  let fatHit = 0;
  let fatDays = 0;
  let carbsHit = 0;
  let carbsDays = 0;
  for (const day of days) {
    if (day.protein_target > 0) {
      proteinDays += 1;
      if (macroInGoal(day.protein, day.protein_target, "protein")) {
        proteinHit += 1;
      }
    }
    if (day.fat_target > 0) {
      fatDays += 1;
      if (macroInGoal(day.fat, day.fat_target, "fat")) {
        fatHit += 1;
      }
    }
    if (day.carbs_target > 0) {
      carbsDays += 1;
      if (macroInGoal(day.carbs, day.carbs_target, "carbs")) {
        carbsHit += 1;
      }
    }
  }

  const completedIn = (start: string, end: string): number =>
    snapshot.brief.gym.sessions.filter(
      (session) =>
        session.status === "completed" &&
        session.date >= start &&
        session.date <= end,
    ).length;
  const gymSessions = completedIn(from, to);
  const priorTo = shiftIsoDate(from, -1);
  const gymPrevious = completedIn(priorFrom, priorTo);

  const weekWeights = averageWeight(snapshot.brief.nutrition.days, from, to);
  const priorWeights = averageWeight(
    snapshot.brief.nutrition.days,
    priorFrom,
    shiftIsoDate(from, -1),
  );
  const weightDelta =
    weekWeights != null && priorWeights != null
      ? weekWeights - priorWeights
      : null;

  const records = snapshot.brief.gym.records.filter(
    (record) => record.date >= from && record.date <= to,
  ).length;

  return weeklyDigestText({
    proteinHit,
    proteinDays,
    fatHit,
    fatDays,
    carbsHit,
    carbsDays,
    gymSessions,
    gymPrevious,
    weightDelta,
    records,
  });
}

function averageWeight(
  days: ReadonlyArray<{ date: string; weight: number | null }>,
  from: string,
  to: string,
): number | null {
  const weights = days
    .filter((day) => day.date >= from && day.date <= to)
    .map((day) => day.weight)
    .filter((value): value is number => value != null && value > 0);
  if (weights.length === 0) {
    return null;
  }
  const sum = weights.reduce((total, value) => total + value, 0);
  return sum / weights.length;
}
