"use client";

import { useEffect, useState } from "react";
import type { DayWithMeals, MacroGoals } from "@/entities/day";
import {
  clearTrainingFlip,
  formatBodyWeight,
  readTrainingFlip,
} from "@/entities/day";
import type {
  CopyDayHint,
  DayType,
  EnergyGoalOffer,
  MealItem,
  MealType,
  NamedMealHint,
} from "@/entities/nutrition";
import type {
  EarlyHabitSnapshot,
  HabitBridgeSnapshot,
} from "@/entities/retention";
import { ReviewCta } from "@/features/ai";
import { haptic } from "@/shared/lib/telegram";
import { SmoothCollapse } from "@/shared/ui/smooth-collapse";
import { useUndoToast } from "@/shared/ui/undo-toast-provider";
import { WeekProgressShare } from "@/widgets/share";
import { SaveDayTemplateButton } from "./save-day-template-button";
import { TodayDayMeals } from "./today-day-meals";
import { TodayDayStrip } from "./today-day-strip";
import { TodayDayViewCloseBlock } from "./today-day-view-close-block";
import { TodayDayViewSummaryCard } from "./today-day-view-summary-card";
import { TodayDiaryLinks } from "./today-diary-links";
import { TodayEmptyStart } from "./today-empty-start";
import { TodayExtrasSection } from "./today-extras-section";
import { TodayGymAsk } from "./today-gym-ask";
import { TodayHintSlot } from "./today-hint-slot";
import { TodayNextSession } from "./today-next-session";
import { MemoTodayProteinClose } from "./today-protein-close";
import { useReviewOffer } from "./use-review-offer";
import { useTodayDayDerived } from "./use-today-day-derived";
import { useTodayWorkoutPeek } from "./use-today-workout-peek";

export function TodayDayView({
  date,
  today,
  writable,
  viewOnly,
  shownDay,
  visibleMeals,
  hiddenMealKcal,
  hiddenMealTypes,
  fact,
  remainingMealTypes,
  dayHasItems,
  yesterdayExists,
  yesterdayHasFood,
  retentionTail,
  earlyHabit,
  earlyHabitSnapshot,
  priorFoodLogDays,
  habitBridge,
  habitBridgeSnapshot,
  energyGoal,
  energyGoalHint,
  onApplyEnergyGoal,
  onDismissEnergyGoal,
  energyGoalBusy,
  onOpenYesterday,
  copyDays,
  namedMeals,
  lastBodyWeight,
  lastBodyWeightDate,
  lastWaist,
  lastWaistDate,
  accountAgeDays,
  goals,
  weightSteady,
  priorProteinHits,
  reviewReady,
  gymEnabled,
  workoutState,
  effectiveTraining,
  busy,
  saveBodyWeight,
  saveWaist,
  switchType,
  copyYesterday,
  saveDayAsTemplate,
  fillMealFromTemplate,
  copyMealFromDate,
  applyNamedMeal,
  saveNamedMeal,
  shareMeal,
  shareNamedMeal,
  deleteNamedMeal,
  deleteItem,
  aiCapture = false,
  aiText = false,
}: {
  date: string;
  today: string;
  writable: boolean;
  viewOnly: boolean;
  shownDay: DayWithMeals;
  visibleMeals: DayWithMeals["meals"];
  hiddenMealKcal: number;
  hiddenMealTypes: MealType[];
  fact: { protein: number; fat: number; carbs: number; kcal: number };
  remainingMealTypes: ReadonlySet<MealType>;
  dayHasItems: boolean;
  yesterdayExists: boolean;
  yesterdayHasFood: boolean;
  retentionTail: boolean;
  earlyHabit: boolean;
  earlyHabitSnapshot: EarlyHabitSnapshot | null;
  priorFoodLogDays: number;
  habitBridge: boolean;
  habitBridgeSnapshot: HabitBridgeSnapshot | null;
  energyGoal: EnergyGoalOffer | null;
  energyGoalHint: string | null;
  onApplyEnergyGoal: () => void;
  onDismissEnergyGoal: (dismissedKcal: number) => void;
  energyGoalBusy: boolean;
  onOpenYesterday: () => void;
  copyDays: CopyDayHint[];
  namedMeals: NamedMealHint[];
  lastBodyWeight: number | null;
  lastBodyWeightDate: string | null;
  lastWaist: number | null;
  lastWaistDate: string | null;
  accountAgeDays: number | null;
  goals: MacroGoals;
  weightSteady: boolean;
  priorProteinHits: number;
  reviewReady: boolean;
  gymEnabled: boolean;
  workoutState: unknown;
  effectiveTraining: boolean;
  busy: boolean;
  saveBodyWeight: (value: number | null) => Promise<void>;
  saveWaist: (value: number | null) => Promise<void>;
  switchType: (dayType: DayType) => Promise<boolean>;
  copyYesterday: () => Promise<void>;
  saveDayAsTemplate: () => Promise<void>;
  fillMealFromTemplate: (mealId: string) => Promise<void>;
  copyMealFromDate: (
    mealId: string,
    mealType: MealType,
    sourceDate: string,
  ) => Promise<void>;
  applyNamedMeal: (
    mealId: string,
    mealType: MealType,
    namedMealId: string,
  ) => Promise<void>;
  saveNamedMeal: (mealId: string, mealType: MealType) => Promise<void>;
  shareMeal: (mealId: string) => Promise<void>;
  shareNamedMeal: (namedMealId: string) => Promise<void>;
  deleteNamedMeal: (namedMealId: string, name: string) => Promise<void>;
  deleteItem: (item: MealItem) => Promise<void>;
  aiCapture?: boolean;
  aiText?: boolean;
}) {
  const undo = useUndoToast();
  const [summaryOpen, setSummaryOpen] = useState(false);
  const reviewOffer = useReviewOffer(reviewReady);
  const peek = useTodayWorkoutPeek(
    gymEnabled && date >= today && !viewOnly,
    date,
    workoutState,
  );
  useEffect(() => {
    if (viewOnly || readTrainingFlip() !== date) {
      return;
    }
    clearTrainingFlip();
    undo({
      message: "День — тренировка.",
      actionLabel: "Вернуть",
      onUndo: () => {
        void switchType("rest");
      },
    });
  }, [date, switchType, undo, viewOnly]);
  const {
    setQuickMealChoice,
    hiddenNote,
    remainingProtein,
    muscleNutritionHint,
    addHref,
    quickLogMealId,
    quickLogMeals,
    proteinLogMealId,
    showEmptyStart,
    emptyTextMeal,
    showSaveTemplate,
    proteinMealCount,
    trainingGap,
    weightGap,
    waistGap,
    startCopy,
    habitSnapshot,
    showWeekShare,
    topNudge,
    foodStreakLine,
  } = useTodayDayDerived({
    date,
    today,
    viewOnly,
    shownDay,
    visibleMeals,
    hiddenMealKcal,
    hiddenMealTypes,
    fact,
    dayHasItems,
    yesterdayExists,
    yesterdayHasFood,
    retentionTail,
    earlyHabit,
    earlyHabitSnapshot,
    priorFoodLogDays,
    habitBridge,
    habitBridgeSnapshot,
    accountAgeDays,
    goals,
    lastBodyWeightDate,
    lastWaistDate,
    priorProteinHits,
    gymEnabled,
    effectiveTraining,
    busy,
    aiText,
  });
  const weekShare = showWeekShare ? (
    <WeekProgressShare tone="card" motion={false} />
  ) : null;
  const filledMeals = visibleMeals.filter(
    (meal) => meal.items.length > 0,
  ).length;

  async function switchDay(next: DayType) {
    const previous: DayType = effectiveTraining ? "training" : "rest";
    const applied = await switchType(next);
    if (!applied) {
      return;
    }
    undo({
      message: next === "training" ? "День: тренировка" : "День: отдых",
      actionLabel: "Вернуть",
      onUndo: () => {
        void switchType(previous);
      },
    });
  }

  function openMorningWeight() {
    haptic("tap");
    setSummaryOpen(true);
    window.setTimeout(() => {
      document
        .querySelector<HTMLInputElement>('input[aria-label="Вес тела"]')
        ?.focus();
    }, 320);
  }

  const daySummary = (
    <TodayDayViewSummaryCard
      shownDay={shownDay}
      fact={fact}
      lastBodyWeight={lastBodyWeight}
      lastWaist={lastWaist}
      weightSteady={weightSteady}
      priorProteinHits={priorProteinHits}
      foodStreakLine={foodStreakLine}
      trainingGap={trainingGap}
      weightGap={weightGap}
      waistGap={waistGap}
      writable={writable}
      viewOnly={viewOnly}
      busy={busy}
      saveBodyWeight={saveBodyWeight}
      saveWaist={saveWaist}
    />
  );

  const mealsBlock = dayHasItems ? (
    <TodayDayMeals
      date={date}
      today={today}
      viewOnly={viewOnly}
      visibleMeals={visibleMeals}
      remainingMealTypes={remainingMealTypes}
      dayProtein={fact.protein}
      proteinMealCount={proteinMealCount}
      copyDays={copyDays}
      namedMeals={namedMeals}
      busy={busy}
      fillMealFromTemplate={fillMealFromTemplate}
      copyMealFromDate={copyMealFromDate}
      applyNamedMeal={applyNamedMeal}
      saveNamedMeal={saveNamedMeal}
      shareMeal={shareMeal}
      shareNamedMeal={shareNamedMeal}
      deleteNamedMeal={deleteNamedMeal}
      deleteItem={deleteItem}
      aiCapture={aiCapture}
      aiText={aiText}
      logBusy={busy}
    />
  ) : null;

  const mealTail =
    dayHasItems && hiddenNote ? (
      <p className="px-1 text-sm text-muted-foreground">{hiddenNote}</p>
    ) : null;

  const closeTheDay = (
    <TodayDayViewCloseBlock
      dayHasItems={dayHasItems}
      viewOnly={viewOnly}
      date={date}
      quickLogMealId={quickLogMealId}
      muscleNutritionHint={summaryOpen ? muscleNutritionHint : null}
      onQuickMealChange={setQuickMealChoice}
      busy={busy}
      visibleMeals={visibleMeals}
    />
  );

  const reviewBlock =
    viewOnly || !reviewOffer.show ? null : (
      <ReviewCta from="today" onOpen={reviewOffer.open} />
    );

  const foodBlock = dayHasItems ? (
    <div className="flex flex-col gap-3">
      {mealsBlock}
      {mealTail}
      {showSaveTemplate ? (
        <div className="animate-rise pt-0.5">
          <SaveDayTemplateButton
            isTrainingDay={shownDay.is_training_day}
            busy={busy}
            onSave={() => void saveDayAsTemplate()}
          />
        </div>
      ) : null}
    </div>
  ) : null;
  const scoreBlock = (
    <SmoothCollapse open={summaryOpen}>
      <div className="pt-0.5">{daySummary}</div>
    </SmoothCollapse>
  );

  const extraNodes = [weekShare, reviewBlock].filter((node) => node != null);
  const todayExtras =
    !dayHasItems || extraNodes.length === 0 ? null : extraNodes.length === 1 ? (
      extraNodes[0]
    ) : (
      <TodayExtrasSection>{extraNodes}</TodayExtrasSection>
    );

  const hasNextSession =
    date >= today && gymEnabled && effectiveTraining && !viewOnly;
  const hasGymAsk =
    showEmptyStart &&
    date === today &&
    gymEnabled &&
    peek != null &&
    peek.scheduleManaged !== true;
  const canCloseProtein =
    !viewOnly &&
    dayHasItems &&
    remainingProtein >= 8 &&
    quickLogMeals.length > 0;

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-col gap-2.5">
        <TodayDayStrip
          training={effectiveTraining}
          gymEnabled={gymEnabled}
          busy={busy}
          viewOnly={viewOnly}
          remainingKcal={shownDay.target_kcal - fact.kcal}
          factKcal={fact.kcal}
          targetKcal={shownDay.target_kcal}
          factProtein={fact.protein}
          targetProtein={shownDay.target_protein}
          factFat={fact.fat}
          targetFat={shownDay.target_fat}
          factCarbs={fact.carbs}
          targetCarbs={shownDay.target_carbs}
          filledMeals={filledMeals}
          summaryOpen={summaryOpen}
          onToggleSummary={() => setSummaryOpen((open) => !open)}
          onSwitchType={switchDay}
          weightHint={
            !viewOnly &&
            date === today &&
            shownDay.body_weight == null &&
            !summaryOpen
              ? `Записать вес${
                  lastBodyWeight != null
                    ? ` · было ${formatBodyWeight(lastBodyWeight)} кг`
                    : ""
                }`
              : null
          }
          onRecordWeight={openMorningWeight}
        />
        {scoreBlock}
        {canCloseProtein ? (
          <MemoTodayProteinClose
            date={date}
            today={today}
            busy={busy}
            remainingProtein={remainingProtein}
            fact={fact}
            shownDay={shownDay}
            quickLogMeals={quickLogMeals}
            proteinLogMealId={proteinLogMealId}
            onMealId={setQuickMealChoice}
          />
        ) : null}
        {hasNextSession ? (
          <TodayNextSession peek={peek} date={date} isFuture={date > today} />
        ) : null}
        {hasGymAsk ? (
          <TodayGymAsk
            date={date}
            busy={busy}
            peek={peek}
            onSwitchType={switchType}
          />
        ) : null}
      </div>

      {showEmptyStart ? (
        <div className="animate-rise">
          <TodayEmptyStart
            yesterdayHasFood={yesterdayHasFood}
            copy={startCopy}
            addHref={addHref}
            busy={busy}
            onCopyYesterday={() => void copyYesterday()}
            textMeal={emptyTextMeal}
          />
        </div>
      ) : null}

      {foodBlock}

      <div className="flex flex-col gap-3">
        <TodayHintSlot
          dayHasItems={dayHasItems}
          topNudge={topNudge}
          habitSnapshot={habitSnapshot}
          onOpenYesterday={onOpenYesterday}
          date={date}
          today={today}
          viewOnly={viewOnly}
          energyGoal={energyGoal}
          energyGoalHint={energyGoalHint}
          energyGoalBusy={energyGoalBusy}
          onApplyEnergyGoal={onApplyEnergyGoal}
          onDismissEnergyGoal={onDismissEnergyGoal}
        />

        {closeTheDay}
      </div>

      <div className="flex flex-col gap-3 pt-0.5">
        <TodayDiaryLinks />
        {todayExtras}
        {!dayHasItems ? weekShare : null}
        {!dayHasItems ? reviewBlock : null}
      </div>
    </div>
  );
}
