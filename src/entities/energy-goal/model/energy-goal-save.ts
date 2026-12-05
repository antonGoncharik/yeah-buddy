import type { DayWithMeals } from "@/entities/day/@x/energy-goal";
import {
  calendarDateInTimeZone,
  shiftIsoDate,
} from "@/entities/day/@x/energy-goal";
import {
  getDayByDate,
  listDaysInRange,
} from "@/entities/day/@x/energy-goal/index.server";

import {
  ENERGY_GOAL_LOOKBACK_DAYS,
  type EnergyGoalPlan,
  energyGoalOffer,
} from "@/entities/nutrition/@x/energy-goal";
import {
  effectiveTrainingDay,
  gymFeaturesEnabled,
  type UserSettings,
} from "@/entities/user/@x/energy-goal";
import {
  getUserSettings,
  saveUserSettings,
} from "@/entities/user/@x/energy-goal/index.server";

import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

export type EnergyGoalSaveResult = {
  energyGoal: null;
  goals?: {
    restProtein: number;
    restCarbs: number;
    trainingProtein: number;
    trainingCarbs: number;
  };
  day?: DayWithMeals;
};

export async function loadEnergyGoalOffer(
  userId: string,
  today: string,
  settings: UserSettings | null,
): Promise<EnergyGoalPlan | null> {
  if (settings?.goal == null) {
    return null;
  }

  const days = await listDaysInRange(
    userId,
    shiftIsoDate(today, 1 - ENERGY_GOAL_LOOKBACK_DAYS),
    today,
  );
  return offerFrom(settings, days);
}

export async function applyEnergyGoal(
  userId: string,
): Promise<EnergyGoalSaveResult | null> {
  const settings = await getUserSettings(userId);
  if (!settings) {
    return null;
  }

  const today = calendarDateInTimeZone(settings.timezone);
  const plan = await loadEnergyGoalOffer(userId, today, settings);
  if (!plan) {
    return { energyGoal: null };
  }

  const day = await writeTodayTargets(userId, today, plan, settings);
  const saved = await saveUserSettings(userId, {
    rest_protein: plan.rest.protein,
    rest_fat: plan.rest.fat,
    rest_carbs: plan.restCarbs,
    training_protein: plan.training.protein,
    training_fat: plan.training.fat,
    training_carbs: plan.trainingCarbs,
    energy_goal_dismissed_kcal: null,
  });

  return {
    energyGoal: null,
    goals: {
      restProtein: saved.rest_protein,
      restCarbs: saved.rest_carbs,
      trainingProtein: saved.training_protein,
      trainingCarbs: saved.training_carbs,
    },
    ...(day ? { day } : {}),
  };
}

export async function dismissEnergyGoal(
  userId: string,
  dismissedKcalFromClient?: number,
): Promise<EnergyGoalSaveResult | null> {
  const settings = await getUserSettings(userId);
  if (!settings) {
    return null;
  }

  const today = calendarDateInTimeZone(settings.timezone);
  const plan = await loadEnergyGoalOffer(userId, today, settings);
  const dismissedKcal = resolveDismissedKcal(
    dismissedKcalFromClient,
    plan?.restKcal,
  );
  if (dismissedKcal == null) {
    return { energyGoal: null };
  }

  await saveUserSettings(userId, {
    energy_goal_dismissed_kcal: dismissedKcal,
  });
  return { energyGoal: null };
}

function resolveDismissedKcal(
  fromClient: number | undefined,
  fromPlan: number | undefined,
): number | null {
  const candidate = fromClient ?? fromPlan;
  if (candidate == null || !Number.isFinite(candidate)) {
    return null;
  }
  const rounded = Math.round(candidate);
  if (rounded < 0 || rounded > 20_000) {
    return null;
  }
  return rounded;
}

function offerFrom(
  settings: UserSettings,
  days: Awaited<ReturnType<typeof listDaysInRange>>,
): EnergyGoalPlan | null {
  return energyGoalOffer({
    days: days.map((day) => ({
      date: day.date,
      fact_kcal: day.fact_kcal,
      target_kcal: day.target_kcal,
      body_weight: day.body_weight,
      is_training_day: day.is_training_day,
    })),
    goal: settings.goal,
    sex: settings.sex,
    goal_pace: settings.goal_pace,
    restProtein: settings.rest_protein,
    restFat: settings.rest_fat,
    restCarbs: settings.rest_carbs,
    trainingProtein: settings.training_protein,
    trainingFat: settings.training_fat,
    trainingCarbs: settings.training_carbs,
    dismissedKcal: settings.energy_goal_dismissed_kcal,
    height_cm: settings.height_cm,
    gymEnabled: gymFeaturesEnabled(settings),
  });
}

async function writeTodayTargets(
  userId: string,
  today: string,
  plan: EnergyGoalPlan,
  settings: UserSettings,
): Promise<DayWithMeals | null> {
  const day = await getDayByDate(userId, today);
  if (!day) {
    return null;
  }

  const targets = effectiveTrainingDay(settings, day)
    ? plan.training
    : plan.rest;
  const supabase = createSupabaseServerClient();
  const updated = await supabase
    .from("days")
    .update({
      target_protein: targets.protein,
      target_fat: targets.fat,
      target_carbs: targets.carbs,
    })
    .eq("id", day.id)
    .eq("user_id", userId);

  if (updated.error) {
    throw updated.error;
  }

  return getDayByDate(userId, today);
}
