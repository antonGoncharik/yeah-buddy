"use client";

import { useState } from "react";
import type { DayWithMeals } from "@/entities/day";
import { isTempId, withDateQuery } from "@/entities/day";
import type {
  CopyDayHint,
  MealItem,
  MealType,
  NamedMealHint,
} from "@/entities/nutrition";
import { mealProteinShareLine, sumMealItems } from "@/entities/nutrition";
import { MealCard } from "@/widgets/day";
import { MealGramsSheet } from "./meal-grams-sheet";
import { MealLumpSheet } from "./meal-lump-sheet";

function withScanQuery(href: string): string {
  return href.includes("?") ? `${href}&scan=1` : `${href}?scan=1`;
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
  const firstEmptyMealId = viewOnly
    ? null
    : (visibleMeals.find((meal) => meal.items.length === 0)?.id ?? null);

  return (
    <>
      {visibleMeals.map((meal, index) => (
        <MealCard
          key={meal.id}
          mealType={meal.meal_type}
          defaultFoldedEmpty={
            !viewOnly && meal.items.length === 0 && meal.id !== firstEmptyMealId
          }
          items={meal.items.map((item) => ({
            id: item.id,
            name: item.name_snapshot,
            grams: item.grams,
            protein: item.protein,
            fat: item.fat,
            carbs: item.carbs,
            kcal: item.kcal,
            lump: item.food_id == null,
          }))}
          itemHref={
            viewOnly
              ? undefined
              : (item) =>
                  isTempId(item.id)
                    ? ""
                    : withDateQuery(`/today/items/${item.id}`, date, today)
          }
          addHref={
            viewOnly || isTempId(meal.id)
              ? undefined
              : withDateQuery(`/today/meals/${meal.id}/add`, date, today)
          }
          barcodeHref={
            viewOnly || isTempId(meal.id)
              ? undefined
              : withScanQuery(
                  withDateQuery(`/today/meals/${meal.id}/add`, date, today),
                )
          }
          mealId={viewOnly || isTempId(meal.id) ? undefined : meal.id}
          plateHref={
            viewOnly || isTempId(meal.id) || !aiCapture
              ? undefined
              : withDateQuery(`/today/meals/${meal.id}/plate`, date, today)
          }
          dictateHref={
            viewOnly || isTempId(meal.id) || !aiCapture
              ? undefined
              : withDateQuery(`/today/meals/${meal.id}/dictate`, date, today)
          }
          aiText={aiText && !viewOnly && !isTempId(meal.id)}
          logDate={date}
          logBusy={logBusy}
          date={date}
          copyDays={copyDays}
          namedMeals={namedMeals}
          onCopyDate={
            viewOnly
              ? undefined
              : (sourceDate) =>
                  void copyMealFromDate(meal.id, meal.meal_type, sourceDate)
          }
          onApplyNamed={
            viewOnly
              ? undefined
              : (namedMealId) =>
                  void applyNamedMeal(meal.id, meal.meal_type, namedMealId)
          }
          onSaveNamed={
            viewOnly
              ? undefined
              : () => void saveNamedMeal(meal.id, meal.meal_type)
          }
          onShareMeal={
            viewOnly || isTempId(meal.id) || !shareMeal
              ? undefined
              : () => void shareMeal(meal.id)
          }
          onShareNamed={
            viewOnly || !shareNamedMeal
              ? undefined
              : (namedMealId) => void shareNamedMeal(namedMealId)
          }
          onDeleteNamed={
            viewOnly
              ? undefined
              : (namedMealId, name) => void deleteNamedMeal(namedMealId, name)
          }
          onFillTemplate={
            viewOnly || !remainingMealTypes.has(meal.meal_type)
              ? undefined
              : () => void fillMealFromTemplate(meal.id)
          }
          copyBusy={busy}
          readOnly={viewOnly}
          proteinShare={mealProteinShareLine(
            sumMealItems(meal.items).protein,
            dayProtein,
            proteinMealCount,
          )}
          className="animate-rise"
          style={{ animationDelay: `${80 + index * 50}ms` }}
          onDeleteItem={
            viewOnly
              ? undefined
              : (item) => {
                  const row = meal.items.find((entry) => entry.id === item.id);
                  if (row) {
                    void deleteItem(row);
                  }
                }
          }
          onEditItemGrams={
            viewOnly
              ? undefined
              : (item) => {
                  if (isTempId(item.id)) {
                    return;
                  }
                  const row = meal.items.find((entry) => entry.id === item.id);
                  if (!row) {
                    return;
                  }
                  if (row.food_id) {
                    setPortion(row);
                    return;
                  }
                  setLump(row);
                }
          }
        />
      ))}
      {portion ? (
        <MealGramsSheet
          item={portion}
          date={date}
          meals={visibleMeals.map((meal) => ({
            id: meal.id,
            meal_type: meal.meal_type,
          }))}
          itemHref={withDateQuery(`/today/items/${portion.id}`, date, today)}
          onClose={() => setPortion(null)}
        />
      ) : null}
      {lump ? (
        <MealLumpSheet
          item={lump}
          date={date}
          meals={visibleMeals.map((meal) => ({
            id: meal.id,
            meal_type: meal.meal_type,
          }))}
          onClose={() => setLump(null)}
        />
      ) : null}
    </>
  );
}
