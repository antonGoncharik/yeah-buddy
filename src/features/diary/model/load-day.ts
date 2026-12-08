import { reviewCtaReady } from "@/entities/ai";
import {
  calendarDateInTimeZone,
  dayHasFood as historyDayHasFood,
  isDayWritable,
  recipeFromTemplate,
  shiftIsoDate,
  writeStateFromDay,
} from "@/entities/day";
import {
  getDayByDate,
  getLastBodyWeight,
  getLastWaist,
  listBodyWeightsInRange,
  listCopyDays,
  listDaysInRange,
  yesterdayCopyHint,
} from "@/entities/day/index.server";
import {
  getActiveMealTemplate,
  listNamedMealHints,
} from "@/entities/food/index.server";
import type { DayHistoryRow } from "@/entities/nutrition";
import {
  DEFAULT_REST_MACRO_GOALS,
  DEFAULT_TRAINING_MACRO_GOALS,
  ENERGY_GOAL_LOOKBACK_DAYS,
  energyGoalHint,
  energyGoalOffer,
  energyGoalPayload,
  PROTEIN_STREAK_WINDOW,
  priorProteinHits,
  proteinClosed,
  STEADY_WEIGHT_DAYS,
  steadyWeightLine,
  sumMeals,
} from "@/entities/nutrition";
import {
  buildEarlyHabitSnapshot,
  buildHabitBridgeSnapshot,
  inEarlyHabitWindow,
  inHabitBridgeWindow,
  inRetentionTail,
  onboardingAgeDays,
  priorFoodLogDays,
} from "@/entities/retention";
import { DEFAULT_TIMEZONE } from "@/entities/telegram/index.server";
import { gymFeaturesEnabled } from "@/entities/user";
import { getUserSettings } from "@/entities/user/index.server";
import { countCompletedSessions } from "@/entities/workout/index.server";

export async function loadDiaryDay(userId: string, date: string) {
  const session = { userId };
  const settings = await getUserSettings(session.userId);
  const timeZone = settings?.timezone ?? DEFAULT_TIMEZONE;
  const today = calendarDateInTimeZone(timeZone);
  const ageDays = onboardingAgeDays(
    settings?.onboarding_completed_at,
    today,
    timeZone,
  );
  const statsAnchor = date > today ? today : date;
  const streakStart = shiftIsoDate(statsAnchor, 1 - PROTEIN_STREAK_WINDOW);
  const weekStart = shiftIsoDate(today, -6);
  const viewingToday = date === today;
  const gymEnabled = gymFeaturesEnabled(settings);
  const earlyHabit = viewingToday && inEarlyHabitWindow(ageDays);
  const habitBridge = viewingToday && inHabitBridgeWindow(ageDays);
  const needWeekGym = gymEnabled && viewingToday && (earlyHabit || habitBridge);
  const [
    day,
    yesterday,
    lastBodyWeight,
    lastWaist,
    copyDays,
    namedMeals,
    rest,
    training,
    recentWeights,
    recentDays,
    gymCount,
    gymWeekCount,
    energyDays,
  ] = await Promise.all([
    getDayByDate(session.userId, date),
    yesterdayCopyHint(session.userId, date),
    getLastBodyWeight(session.userId, statsAnchor),
    getLastWaist(session.userId, statsAnchor),
    listCopyDays(session.userId, date),
    listNamedMealHints(session.userId),
    getActiveMealTemplate(session.userId, "rest"),
    getActiveMealTemplate(session.userId, "training"),
    listBodyWeightsInRange(
      session.userId,
      shiftIsoDate(statsAnchor, 1 - STEADY_WEIGHT_DAYS),
      statsAnchor,
    ),
    listDaysInRange(session.userId, streakStart, statsAnchor),
    viewingToday
      ? countCompletedSessions(session.userId, {
          start: streakStart,
          end: today,
        })
      : Promise.resolve(0),
    needWeekGym
      ? countCompletedSessions(session.userId, {
          start: weekStart,
          end: today,
        })
      : Promise.resolve(0),
    viewingToday
      ? listDaysInRange(
          session.userId,
          shiftIsoDate(today, 1 - ENERGY_GOAL_LOOKBACK_DAYS),
          today,
        )
      : Promise.resolve([] as DayHistoryRow[]),
  ]);

  const reviewReadyFlag =
    viewingToday &&
    reviewCtaReady({
      loggedDays: recentDays.filter(historyDayHasFood).length,
      completedWorkouts: gymCount,
      ageDays,
    });

  const priorFood = priorFoodLogDays(recentDays, date);
  const dayFact = day != null ? sumMeals(day.meals) : null;
  const todayHasFood =
    day?.meals.some((meal) => meal.items.length > 0) ?? false;
  const todayProteinClosed =
    day != null &&
    dayFact != null &&
    proteinClosed(day.target_protein - dayFact.protein, dayFact.protein);

  return {
    day,
    gymEnabled,
    today,
    writable: isDayWritable(date, today, writeStateFromDay(day)),
    yesterdayExists: yesterday.exists,
    yesterdayMealTypes: yesterday.mealTypes,
    lastBodyWeight: lastBodyWeight?.weight ?? null,
    lastBodyWeightDate: lastBodyWeight?.date ?? null,
    lastWaist: lastWaist?.cm ?? null,
    lastWaistDate: lastWaist?.date ?? null,
    accountAgeDays: onboardingAgeDays(
      settings?.onboarding_completed_at,
      date,
      timeZone,
    ),
    goal: settings?.goal ?? null,
    goals: {
      restProtein: settings?.rest_protein ?? DEFAULT_REST_MACRO_GOALS.protein,
      restCarbs: settings?.rest_carbs ?? DEFAULT_REST_MACRO_GOALS.carbs,
      trainingProtein:
        settings?.training_protein ?? DEFAULT_TRAINING_MACRO_GOALS.protein,
      trainingCarbs:
        settings?.training_carbs ?? DEFAULT_TRAINING_MACRO_GOALS.carbs,
    },
    weightSteady:
      steadyWeightLine(
        new Map(recentWeights.map((row) => [row.date, row.weight])),
        date,
      ) != null,
    priorProteinHits: priorProteinHits(recentDays, date),
    priorFoodLogDays: priorFood,
    earlyHabit,
    earlyHabitSnapshot:
      earlyHabit && ageDays != null
        ? buildEarlyHabitSnapshot({
            accountAgeDays: ageDays,
            todayHasFood,
            priorFoodLogDays: priorFood,
            todayProteinClosed,
            priorProteinHits: priorProteinHits(recentDays, date),
            gymSessionsWeek: gymWeekCount,
          })
        : null,
    retentionTail: viewingToday && inRetentionTail(ageDays),
    habitBridge,
    habitBridgeSnapshot:
      habitBridge && ageDays != null
        ? buildHabitBridgeSnapshot({
            today,
            recentDays,
            gymSessionsWeek: gymWeekCount,
            reviewReady: reviewReadyFlag,
          })
        : null,
    mealTemplateFillPromptDismissed:
      settings?.meal_template_fill_prompt_dismissed === true,
    ...(() => {
      const energyDaysPayload = energyDays.map((row) => ({
        date: row.date,
        fact_kcal: row.fact_kcal,
        target_kcal: row.target_kcal,
        body_weight: row.body_weight,
        is_training_day: row.is_training_day,
      }));
      const energyInputs = {
        days: energyDaysPayload,
        goal: settings?.goal ?? null,
        sex: settings?.sex ?? null,
        goal_pace: settings?.goal_pace ?? null,
        restProtein: settings?.rest_protein ?? DEFAULT_REST_MACRO_GOALS.protein,
        restFat: settings?.rest_fat ?? DEFAULT_REST_MACRO_GOALS.fat,
        restCarbs: settings?.rest_carbs ?? DEFAULT_REST_MACRO_GOALS.carbs,
        trainingProtein:
          settings?.training_protein ?? DEFAULT_TRAINING_MACRO_GOALS.protein,
        trainingFat: settings?.training_fat ?? DEFAULT_TRAINING_MACRO_GOALS.fat,
        trainingCarbs:
          settings?.training_carbs ?? DEFAULT_TRAINING_MACRO_GOALS.carbs,
        dismissedKcal: settings?.energy_goal_dismissed_kcal ?? null,
        height_cm: settings?.height_cm ?? null,
        gymEnabled: gymFeaturesEnabled(settings),
      };
      const energyPlan = viewingToday ? energyGoalOffer(energyInputs) : null;
      return {
        energyGoal: energyGoalPayload(energyPlan),
        energyGoalHint:
          viewingToday && energyPlan == null
            ? energyGoalHint({
                ...energyInputs,
                accountAgeDays: ageDays,
              })
            : null,
      };
    })(),
    reviewReady: reviewReadyFlag,
    copyDays,
    namedMeals,
    recipes: {
      rest: recipeFromTemplate(rest),
      training: recipeFromTemplate(training),
    },
  };
}
