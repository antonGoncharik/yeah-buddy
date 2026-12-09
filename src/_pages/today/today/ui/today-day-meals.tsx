"use client";

import { useCallback, useRef, useState } from "react";
import type { DayWithMeals } from "@/entities/day";
import { isTempId, withDateQuery } from "@/entities/day";
import type {
  CopyDayHint,
  MealItem,
  MealType,
  NamedMealHint,
} from "@/entities/nutrition";
import { MealGramsSheet } from "./meal-grams-sheet";
import { MealLumpSheet } from "./meal-lump-sheet";
import { DayProteinShareProvider, MemoTodayMealCard } from "./today-meal-card";
import { usePieceStep } from "./use-piece-step";

function useStableHandler<Args extends unknown[], Result>(
  fn: (...args: Args) => Result,
): (...args: Args) => Result {
  const ref = useRef(fn);
  ref.current = fn;
  return useCallback((...args: Args) => ref.current(...args), []);
}

function useStableOptional<Args extends unknown[], Result>(
  fn: ((...args: Args) => Result) | undefined,
): ((...args: Args) => Result) | undefined {
  const ref = useRef(fn);
  ref.current = fn;
  const stable = useCallback((...args: Args) => {
    const current = ref.current;
    if (!current) {
      return undefined as Result;
    }
    return current(...args);
  }, []);
  return fn ? stable : undefined;
}

export function TodayDayMeals({
  date,
  today,
  viewOnly,
  visibleMeals,
  remainingMealTypes,
  dayProtein,
  proteinMealCount,
  copyDays,
  namedMeals,
  busy,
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
  logBusy = false,
}: {
  date: string;
  today: string;
  viewOnly: boolean;
  aiCapture?: boolean;
  aiText?: boolean;
  logBusy?: boolean;
  visibleMeals: DayWithMeals["meals"];
  remainingMealTypes: ReadonlySet<MealType>;
  dayProtein: number;
  proteinMealCount: number;
  copyDays: CopyDayHint[];
  namedMeals: NamedMealHint[];
  busy: boolean;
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
  shareMeal?: (mealId: string) => Promise<void>;
  shareNamedMeal?: (namedMealId: string) => Promise<void>;
  deleteNamedMeal: (namedMealId: string, name: string) => Promise<void>;
  deleteItem: (item: MealItem) => Promise<void>;
}) {
  const [portion, setPortion] = useState<MealItem | null>(null);
  const [lump, setLump] = useState<MealItem | null>(null);
  const fillFromTemplate = useStableHandler(fillMealFromTemplate);
  const copyFromDate = useStableHandler(copyMealFromDate);
  const applyNamed = useStableHandler(applyNamedMeal);
  const saveNamed = useStableHandler(saveNamedMeal);
  const shareThisMeal = useStableOptional(shareMeal);
  const shareThisNamed = useStableOptional(shareNamedMeal);
  const removeNamed = useStableHandler(deleteNamedMeal);
  const removeItem = useStableHandler(deleteItem);
  const stepPiece = usePieceStep(date, removeItem);
  const editItem = useCallback((row: MealItem) => {
    if (isTempId(row.id)) {
      return;
    }
    if (row.food_id) {
      setPortion(row);
      return;
    }
    setLump(row);
  }, []);
  const firstEmptyMealId = viewOnly
    ? null
    : (visibleMeals.find((meal) => meal.items.length === 0)?.id ?? null);
  const sheetMeals =
    portion || lump
      ? visibleMeals.map((meal) => ({
          id: meal.id,
          meal_type: meal.meal_type,
        }))
      : [];

  return (
    <DayProteinShareProvider
      dayProtein={dayProtein}
      mealsWithProtein={proteinMealCount}
    >
      {visibleMeals.map((meal, index) => (
        <MemoTodayMealCard
          key={meal.id}
          meal={meal}
          index={index}
          date={date}
          today={today}
          viewOnly={viewOnly}
          foldEmpty={
            !viewOnly && meal.items.length === 0 && meal.id !== firstEmptyMealId
          }
          canFillTemplate={remainingMealTypes.has(meal.meal_type)}
          copyDays={copyDays}
          namedMeals={namedMeals}
          busy={busy}
          aiCapture={aiCapture}
          aiText={aiText}
          logBusy={logBusy}
          fillMealFromTemplate={fillFromTemplate}
          copyMealFromDate={copyFromDate}
          applyNamedMeal={applyNamed}
          saveNamedMeal={saveNamed}
          shareMeal={shareThisMeal}
          shareNamedMeal={shareThisNamed}
          deleteNamedMeal={removeNamed}
          deleteItem={removeItem}
          onEditItem={editItem}
          onStepPiece={stepPiece}
        />
      ))}
      {portion ? (
        <MealGramsSheet
          item={portion}
          date={date}
          meals={sheetMeals}
          itemHref={withDateQuery(`/today/items/${portion.id}`, date, today)}
          onClose={() => setPortion(null)}
        />
      ) : null}
      {lump ? (
        <MealLumpSheet
          item={lump}
          date={date}
          meals={sheetMeals}
          onClose={() => setLump(null)}
        />
      ) : null}
    </DayProteinShareProvider>
  );
}
