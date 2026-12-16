"use client";

import { useDiaryDensity } from "@/entities/day";
import { cn } from "@/shared/lib/core";
import { TodayScreenBody } from "./today-screen-body";
import { TodayScreenChrome } from "./today-screen-chrome";
import { useTodayScreen } from "./use-today-screen";

export function TodayScreen({
  initialDate,
  readOnly = false,
  fromSettings = false,
  aiCapture = false,
  aiText = false,
}: {
  initialDate?: string;
  readOnly?: boolean;
  fromSettings?: boolean;
  aiCapture?: boolean;
  aiText?: boolean;
}) {
  const {
    date,
    today,
    isToday,
    writable,
    catchUp,
    viewOnly,
    contentReady,
    shownDay,
    visibleMeals,
    hiddenMealKcal,
    hiddenMealTypes,
    fact,
    remainingMealTypes,
    dayHasItems,
    yesterdayExists,
    yesterdayHasFood,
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
    gymEnabled,
    effectiveTraining,
    workoutState,
    sessionSettled,
    reviewReady,
    retentionTail,
    earlyHabit,
    earlyHabitSnapshot,
    priorFoodLogDays,
    habitBridge,
    habitBridgeSnapshot,
    energyGoal,
    energyGoalHint,
    applyEnergyGoal,
    dismissEnergyGoal,
    energyGoalBusy,
    busy,
    loadError,
    loading,
    actionError,
    load,
    goToDate,
    goBy,
    createDay,
    copyYesterday,
    saveDayAsTemplate,
    fillMealFromTemplate,
    copyMealFromDate,
    applyNamedMeal,
    saveNamedMeal,
    shareMeal,
    shareNamedMeal,
    deleteNamedMeal,
    switchType,
    saveBodyWeight,
    saveWaist,
    deleteItem,
  } = useTodayScreen({ initialDate, readOnly, fromSettings });

  const fromHistory = readOnly;
  const { density } = useDiaryDensity();
  const compact = density === "compact";
  const openingToday =
    date >= today && !viewOnly && !shownDay && !loadError && !actionError;
  const sessionHold =
    date >= today &&
    !viewOnly &&
    gymEnabled &&
    !sessionSettled &&
    (effectiveTraining || !dayHasItems);
  const showLoading =
    sessionHold ||
    ((loading || !contentReady || openingToday) && shownDay == null);

  return (
    <div
      className={cn(
        "screen-pad-x flex w-full flex-col",
        compact ? "gap-2" : "gap-3.5",
      )}
    >
      <TodayScreenChrome
        date={date}
        today={today}
        writable={writable}
        catchUp={catchUp}
        viewOnly={viewOnly}
        fromHistory={fromHistory}
        fromSettings={fromSettings}
        contentReady={contentReady}
        shownDay={shownDay}
        fact={fact}
        gymEnabled={gymEnabled}
        effectiveTraining={effectiveTraining}
        busy={busy}
        goToDate={goToDate}
        goBy={goBy}
        switchType={switchType}
      />

      <TodayScreenBody
        contentReady={contentReady}
        isToday={isToday}
        viewOnly={viewOnly}
        showLoading={showLoading}
        loadError={loadError}
        actionError={actionError}
        load={load}
        shownDay={shownDay}
        gymEnabled={gymEnabled}
        workoutState={workoutState}
        catchUp={catchUp}
        yesterdayHasFood={yesterdayHasFood}
        busy={busy}
        createDay={createDay}
        copyYesterday={copyYesterday}
        date={date}
        today={today}
        writable={writable}
        visibleMeals={visibleMeals}
        hiddenMealKcal={hiddenMealKcal}
        hiddenMealTypes={hiddenMealTypes}
        fact={fact}
        remainingMealTypes={remainingMealTypes}
        dayHasItems={dayHasItems}
        yesterdayExists={yesterdayExists}
        retentionTail={retentionTail}
        earlyHabit={earlyHabit}
        earlyHabitSnapshot={earlyHabitSnapshot}
        priorFoodLogDays={priorFoodLogDays}
        habitBridge={habitBridge}
        habitBridgeSnapshot={habitBridgeSnapshot}
        energyGoal={energyGoal}
        energyGoalHint={energyGoalHint}
        applyEnergyGoal={applyEnergyGoal}
        dismissEnergyGoal={dismissEnergyGoal}
        energyGoalBusy={energyGoalBusy}
        goToDate={goToDate}
        copyDays={copyDays}
        namedMeals={namedMeals}
        lastBodyWeight={lastBodyWeight}
        lastBodyWeightDate={lastBodyWeightDate}
        lastWaist={lastWaist}
        lastWaistDate={lastWaistDate}
        accountAgeDays={accountAgeDays}
        goals={goals}
        weightSteady={weightSteady}
        priorProteinHits={priorProteinHits}
        reviewReady={reviewReady}
        effectiveTraining={effectiveTraining}
        saveBodyWeight={saveBodyWeight}
        saveWaist={saveWaist}
        switchType={switchType}
        saveDayAsTemplate={saveDayAsTemplate}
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
      />
    </div>
  );
}
