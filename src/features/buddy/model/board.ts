import type { BuddyGymState, BuddyTodayBoard } from "@/entities/buddy";
import {
  getDayByDate,
  getUserCalendarToday,
} from "@/entities/day/index.server";

import { proteinClosed, sumMeals } from "@/entities/nutrition";
import { nextCircleName } from "@/entities/telegram/index.server";

import { getSessionOnDate } from "@/entities/workout/index.server";

import { loadOwnerName } from "@/features/share/@x/buddy/index.server";

import { requireBuddyBoardGrant } from "./store";

export async function loadBuddyBoard(
  viewerId: string,
  grantId: string,
): Promise<BuddyTodayBoard> {
  const grant = await requireBuddyBoardGrant(viewerId, grantId);
  const athleteId = grant.athlete_user_id;
  const today = await getUserCalendarToday(athleteId);

  const [day, session, nextName, name] = await Promise.all([
    getDayByDate(athleteId, today),
    getSessionOnDate(athleteId, today),
    nextCircleName(athleteId),
    loadOwnerName(athleteId),
  ]);

  const fact = day != null ? sumMeals(day.meals) : null;
  const foodLogged = day?.meals.some((meal) => meal.items.length > 0) ?? false;
  const proteinOk =
    day != null &&
    fact != null &&
    day.target_protein > 0 &&
    proteinClosed(day.target_protein - fact.protein, fact.protein);

  const gym = buddyGymState({
    isTrainingDay: day?.is_training_day ?? false,
    sessionStatus: session?.status ?? null,
    nextName,
  });

  return {
    id: grant.id,
    athlete_name: name?.trim() || "Друг",
    expires_at: grant.expires_at,
    date: today,
    food_logged: foodLogged,
    protein_ok: proteinOk,
    gym,
  };
}

function buddyGymState(input: {
  isTrainingDay: boolean;
  sessionStatus: string | null;
  nextName: string | null;
}): { state: BuddyGymState; label: string } {
  if (input.sessionStatus === "completed") {
    return { state: "done", label: "Зал закрыт" };
  }
  if (input.sessionStatus === "planned") {
    return { state: "open", label: "Тренировка открыта" };
  }
  if (input.nextName && input.isTrainingDay) {
    return { state: "queued", label: input.nextName };
  }
  if (!input.isTrainingDay) {
    return { state: "rest", label: "День отдыха" };
  }
  return { state: "none", label: "Без программы" };
}
