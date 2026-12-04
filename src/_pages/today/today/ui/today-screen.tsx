"use client";

import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { useEffect, useState } from "react";
import {
  isTempId,
  latestWritableDayDate,
  nutritionHistoryHref,
  useDiaryDensity,
} from "@/entities/day";
import { formatKcal } from "@/entities/nutrition";
import { CATCH_UP_TITLE, cn, useHorizontalSwipe } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { AppHeader } from "@/shared/ui/app-header";
import { useDayMood } from "@/shared/ui/day-mood";
import { TodayDateNav } from "./today-date-nav";
import { TodayDatePickerSheet } from "./today-date-picker-sheet";
import { TodayDayHeader } from "./today-day-header";
import { TodayDayMark } from "./today-day-mark";
import { TodayScreenBody } from "./today-screen-body";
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
  const { mood } = useDayMood();
  const { density } = useDiaryDensity();
  const compact = density === "compact";
  const [pickerOpen, setPickerOpen] = useState(false);
  const [scrolledPastStrip, setScrolledPastStrip] = useState(false);
  const titleDate = format(new Date(`${date}T00:00:00`), "d MMMM", {
    locale: ru,
  });
  const canGoForward = date < latestWritableDayDate(today);
  const isFuturePlan = date > today;
  const openingToday =
    date >= today && !viewOnly && !shownDay && !loadError && !actionError;
  const showLoading = loading || !contentReady || openingToday;

  useEffect(() => {
    function onScroll() {
      setScrolledPastStrip(window.scrollY > 110);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const headerSwipe = useHorizontalSwipe({
    onSwipeLeft: () => {
      if (canGoForward) {
        haptic("tick");
        goBy(1);
      }
    },
    onSwipeRight: () => {
      haptic("tick");
      goBy(-1);
    },
  });

  const remainingKcal = shownDay ? shownDay.target_kcal - fact.kcal : null;
  const remainingProtein = shownDay
    ? shownDay.target_protein - fact.protein
    : null;
  const showStickyBudget =
    scrolledPastStrip &&
    contentReady &&
    shownDay != null &&
    !viewOnly &&
    remainingKcal != null &&
    remainingProtein != null;

  return (
    <div
      className={cn(
        "screen-pad-x flex w-full flex-col",
        compact ? "gap-2" : "gap-3.5",
      )}
    >
      <div className="today-chrome" {...headerSwipe}>
        <div className="today-chrome-head">
          <AppHeader
            className="px-0 pt-1.5 pb-2.5"
            title={titleDate}
            subtitle={
              viewOnly
                ? "Только просмотр"
                : isFuturePlan
                  ? "План заранее"
                  : catchUp
                    ? CATCH_UP_TITLE
                    : undefined
            }
            backHref={
              fromHistory ? nutritionHistoryHref(fromSettings) : undefined
            }
            titleExpanded={pickerOpen}
            mark={
              mood === "rest" || mood === "training" ? (
                <TodayDayMark training={mood === "training"} />
              ) : null
            }
            onTitleClick={() => {
              haptic("tap");
              setPickerOpen(true);
            }}
            trailing={
              <TodayDateNav
                canGoForward={canGoForward}
                onPrev={() => goBy(-1)}
                onNext={() => goBy(1)}
              />
            }
          />
        </div>
        {showStickyBudget ? (
          <div className="animate-fade flex items-center justify-between gap-2 rounded-xl bg-primary/[0.08] px-2.5 py-1 text-xs">
            <span
              className={cn(
                "font-num font-semibold",
                remainingKcal < 0 ? "text-destructive" : "text-foreground",
              )}
            >
              {remainingKcal < 0
                ? `сверх ${formatKcal(Math.round(-remainingKcal))} ккал`
                : `осталось ${formatKcal(Math.round(remainingKcal))} ккал`}
            </span>
            <span
              className={cn(
                "font-num font-medium",
                remainingProtein <= 0
                  ? "font-semibold text-primary"
                  : "text-muted-foreground",
              )}
            >
              {remainingProtein <= 0
                ? "белок ✓"
                : `Б ${Math.max(0, Math.round(remainingProtein))} г`}
            </span>
          </div>
        ) : null}
        {contentReady && shownDay ? (
          <TodayDayHeader
            date={date}
            today={today}
            writable={writable}
            catchUp={catchUp}
            viewOnly={viewOnly}
            fromHistory={fromHistory}
            isTrainingDay={effectiveTraining}
            busy={busy || isTempId(shownDay.id)}
            switchType={switchType}
            showDayTypeSwitch={gymEnabled}
          />
        ) : null}
      </div>
      {pickerOpen ? (
        <TodayDatePickerSheet
          date={date}
          today={today}
          gymEnabled={gymEnabled}
          onSelect={(next) => {
            setPickerOpen(false);
            if (next !== date) {
              goToDate(next);
            }
          }}
          onCancel={() => setPickerOpen(false)}
        />
      ) : null}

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
