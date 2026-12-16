"use client";

import {
  createContext,
  memo,
  type ReactNode,
  useContext,
  useMemo,
} from "react";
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

const DayProteinShareContext = createContext({
  dayProtein: 0,
  mealsWithProtein: 0,
});

export function DayProteinShareProvider({
  dayProtein,
  mealsWithProtein,
  children,
}: {
  dayProtein: number;
  mealsWithProtein: number;
  children: ReactNode;
}) {
  const value = useMemo(
    () => ({ dayProtein, mealsWithProtein }),
    [dayProtein, mealsWithProtein],
  );
  return (
    <DayProteinShareContext.Provider value={value}>
      {children}
    </DayProteinShareContext.Provider>
  );
}

function MealProteinShare({ mealProtein }: { mealProtein: number }) {
  const { dayProtein, mealsWithProtein } = useContext(DayProteinShareContext);
  const line = mealProteinShareLine(mealProtein, dayProtein, mealsWithProtein);
  if (!line) {
    return null;
  }
  return <p className="text-xs text-muted-foreground tabular-nums">{line}</p>;
}

type Meal = DayWithMeals["meals"][number];

function withScanQuery(href: string): string {
  return href.includes("?") ? `${href}&scan=1` : `${href}?scan=1`;
}

function TodayMealCard({
  meal,
  index,
  date,
  today,
  viewOnly,
  foldEmpty,
  canFillTemplate,
  copyDays,
  namedMeals,
  busy,
  aiCapture,
  aiText,
  logBusy,
  fillMealFromTemplate,
  copyMealFromDate,
  applyNamedMeal,
  saveNamedMeal,
  shareMeal,
  shareNamedMeal,
  deleteNamedMeal,
  deleteItem,
  onEditItem,
  onStepPiece,
}: {
  meal: Meal;
  index: number;
  date: string;
  today: string;
  viewOnly: boolean;
  foldEmpty: boolean;
  canFillTemplate: boolean;
  copyDays: CopyDayHint[];
  namedMeals: NamedMealHint[];
  busy: boolean;
  aiCapture: boolean;
  aiText: boolean;
  logBusy: boolean;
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
  onEditItem: (item: MealItem) => void;
  onStepPiece?: (item: MealItem, direction: -1 | 1) => void;
}) {
  const locked = viewOnly || isTempId(meal.id);
  const mealProtein = sumMealItems(meal.items).protein;
  const addPath = `/today/meals/${meal.id}/add`;
  const addHref = locked ? undefined : withDateQuery(addPath, date, today);

  return (
    <MealCard
      mealType={meal.meal_type}
      defaultFoldedEmpty={foldEmpty}
      items={meal.items.map((item) => ({
        id: item.id,
        name: item.name_snapshot,
        grams: item.grams,
        protein: item.protein,
        fat: item.fat,
        carbs: item.carbs,
        kcal: item.kcal,
        lump: item.food_id == null,
        pieceGrams: item.food_id ? (item.default_portion_g ?? null) : null,
        pieceLabel: item.food_id ? (item.default_portion_label ?? null) : null,
      }))}
      itemHref={
        viewOnly
          ? undefined
          : (item) =>
              isTempId(item.id)
                ? ""
                : withDateQuery(`/today/items/${item.id}`, date, today)
      }
      addHref={addHref}
      barcodeHref={addHref ? withScanQuery(addHref) : undefined}
      labelHref={
        addHref
          ? withDateQuery(
              `/food/new?mealId=${encodeURIComponent(meal.id)}`,
              date,
              today,
            )
          : undefined
      }
      mealId={locked ? undefined : meal.id}
      plateHref={
        locked || !aiCapture
          ? undefined
          : withDateQuery(`/today/meals/${meal.id}/plate`, date, today)
      }
      dictateHref={
        locked || !aiCapture
          ? undefined
          : withDateQuery(`/today/meals/${meal.id}/dictate`, date, today)
      }
      aiText={aiText && !locked}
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
        viewOnly ? undefined : () => void saveNamedMeal(meal.id, meal.meal_type)
      }
      onShareMeal={
        locked || !shareMeal ? undefined : () => void shareMeal(meal.id)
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
        viewOnly || !canFillTemplate
          ? undefined
          : () => void fillMealFromTemplate(meal.id)
      }
      copyBusy={busy}
      readOnly={viewOnly}
      proteinShare={<MealProteinShare mealProtein={mealProtein} />}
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
              const row = meal.items.find((entry) => entry.id === item.id);
              if (row) {
                onEditItem(row);
              }
            }
      }
      onStepPiece={
        viewOnly || !onStepPiece
          ? undefined
          : (item, direction) => {
              const row = meal.items.find((entry) => entry.id === item.id);
              if (row?.food_id) {
                onStepPiece(row, direction);
              }
            }
      }
    />
  );
}

export const MemoTodayMealCard = memo(TodayMealCard);
