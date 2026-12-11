"use client";

import { Check, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { readCachedDay, withDateQuery } from "@/entities/day";
import { parseFoodList, quickAddGrams } from "@/entities/food";
import type { Food, MealType } from "@/entities/nutrition";
import {
  closeDayCombo,
  formatGrams,
  formatKcal,
  formatMacro,
  getMealLabel,
  type ProteinCloseCandidate,
  proteinCloseOffers,
} from "@/entities/nutrition";
import { fetchJson, peekJson } from "@/shared/api";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { SheetFrame } from "@/shared/ui/sheet-frame";
import { addMealItemGrams } from "@/widgets/day";
import { foodsApiUrl } from "@/widgets/foods";

const MAX_SHEET_OFFERS = 5;

export function ProteinCloseSheet({
  date,
  today,
  meals,
  mealId,
  onMealId,
  remainingProtein,
  remainingFat,
  remainingCarbs,
  remainingKcal,
  kcalBudget,
  busy,
  onClose,
}: {
  date: string;
  today: string;
  meals: ReadonlyArray<{ id: string; meal_type: MealType }>;
  mealId: string | null;
  onMealId: (mealId: string) => void;
  remainingProtein: number;
  remainingFat: number;
  remainingCarbs: number;
  remainingKcal: number;
  kcalBudget?: number;
  busy: boolean;
  onClose: () => void;
}) {
  const [lists, setLists] = useState(readFoodLists);
  const [addingKey, setAddingKey] = useState<string | null>(null);
  const [addedNote, setAddedNote] = useState<string | null>(null);
  const addingRef = useRef(false);

  useEffect(() => {
    let gone = false;
    void Promise.all([
      fetchJson(foodsApiUrl("recent")).catch(() => null),
      fetchJson(foodsApiUrl("favorites")).catch(() => null),
      fetchJson(foodsApiUrl("all")).catch(() => null),
    ]).then(([recent, favorites, all]) => {
      if (gone) {
        return;
      }
      const fallback = readFoodLists();
      setLists({
        recent: recent == null ? fallback.recent : parseFoodList(recent),
        favorites:
          favorites == null ? fallback.favorites : parseFoodList(favorites),
        all: all == null ? fallback.all : parseFoodList(all),
      });
    });
    return () => {
      gone = true;
    };
  }, []);

  const targetMeal =
    meals.find((item) => item.id === mealId) ?? meals[0] ?? null;
  const logMealId = targetMeal?.id ?? null;

  const effectiveKcalBudget = kcalBudget ?? remainingKcal;
  const budget = {
    remainingProtein,
    remainingFat,
    remainingCarbs,
    remainingKcal: effectiveKcalBudget,
  };

  const primaryPool = buildCandidates(lists.recent, lists.favorites, []);
  const fullPool = buildCandidates(lists.recent, lists.favorites, lists.all);

  const primaryOffers = proteinCloseOffers(budget, primaryPool, {
    maxOffers: MAX_SHEET_OFFERS,
  });
  const offers =
    primaryOffers.length >= 3
      ? primaryOffers
      : proteinCloseOffers(budget, fullPool, {
          maxOffers: MAX_SHEET_OFFERS,
          includeAll: true,
        });
  const combo =
    closeDayCombo(budget, primaryPool) ?? closeDayCombo(budget, fullPool);

  const byId = new Map(
    [...lists.all, ...lists.favorites, ...lists.recent].map((food) => [
      food.id,
      food,
    ]),
  );

  async function addPieces(
    key: string,
    label: string,
    addedProtein: number,
    pieces: ReadonlyArray<{ foodId: string; grams: number }>,
  ) {
    if (!logMealId || addingRef.current || pieces.length === 0) {
      return;
    }
    addingRef.current = true;
    setAddingKey(key);
    let logged = 0;
    try {
      for (const piece of pieces) {
        const food = byId.get(piece.foodId);
        if (!food) {
          continue;
        }
        const before = loggedGrams(date, piece.foodId);
        await addMealItemGrams({
          date,
          mealId: logMealId,
          food,
          grams: piece.grams,
        });
        if (loggedGrams(date, piece.foodId) > before) {
          logged += 1;
        }
      }
      if (logged > 0) {
        haptic("commit");
        if (remainingProtein - addedProtein < 8) {
          onClose();
          return;
        }
        const mealName = targetMeal ? getMealLabel(targetMeal.meal_type) : "";
        setAddedNote(
          mealName
            ? `Добавил «${label}» в ${mealName.toLocaleLowerCase("ru")}.`
            : `Добавил «${label}».`,
        );
      }
    } finally {
      addingRef.current = false;
      setAddingKey(null);
    }
  }

  const kcalOver = remainingKcal < 0;
  const kcalWarn = effectiveKcalBudget < 0;
  const addHref = logMealId
    ? withDateQuery(`/today/meals/${logMealId}/add`, date, today)
    : "/foods";

  return (
    <SheetFrame
      title="Добить белок"
      onCancel={onClose}
      footer={
        <Button
          type="button"
          variant="ghost"
          className="h-11 w-full text-base"
          onClick={onClose}
        >
          Готово
        </Button>
      }
    >
      <div className="surface-inset flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <span
            aria-hidden
            className="size-2 shrink-0 rounded-full bg-[var(--macro-protein)]"
          />
          Осталось{" "}
          <span className="font-num">
            {Math.max(0, Math.round(remainingProtein))}
          </span>{" "}
          г белка
        </span>
        <span
          className={cn(
            "font-num text-xs font-medium",
            kcalWarn ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {kcalOver
            ? `сверх ${formatKcal(-remainingKcal)} ккал`
            : `в запасе ${formatKcal(remainingKcal)} ккал`}
        </span>
      </div>

      {meals.length > 1 && targetMeal ? (
        <div className="flex flex-col gap-1.5 pt-0.5">
          <span className="text-xs font-medium text-muted-foreground">
            Куда добавить
          </span>
          <div className="flex flex-wrap gap-1.5">
            {meals.map((meal) => {
              const active = meal.id === targetMeal.id;
              return (
                <button
                  key={meal.id}
                  type="button"
                  className={cn(
                    "min-h-9 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-primary/40 bg-primary/12 text-primary"
                      : "border-border/70 bg-card text-muted-foreground hover:text-foreground",
                  )}
                  onClick={() => {
                    haptic("tick");
                    onMealId(meal.id);
                  }}
                >
                  {getMealLabel(meal.meal_type)}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {addedNote ? (
        <p className="flex items-center gap-1.5 rounded-xl bg-primary/10 px-3 py-2 text-xs font-medium text-primary">
          <Check className="size-3.5 shrink-0" aria-hidden />
          {addedNote}
        </p>
      ) : null}

      {combo || offers.length > 0 ? (
        <div className="flex flex-col gap-2 pt-1 pb-2">
          {combo ? (
            <button
              type="button"
              disabled={busy || addingKey != null}
              onClick={() =>
                void addPieces(
                  "combo",
                  combo.pieces.map((piece) => piece.name).join(" + "),
                  combo.protein,
                  combo.pieces,
                )
              }
              className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-primary/8 px-3.5 py-2.5 text-left transition-[transform,background-color] duration-150 hover:bg-primary/12 active:scale-[0.985] disabled:opacity-60"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-semibold tracking-wide text-primary uppercase">
                  Комбо
                </span>
                <span className="mt-0.5 block text-sm font-semibold leading-snug">
                  {combo.pieces
                    .map(
                      (piece) => `${piece.name} ${formatGrams(piece.grams)} г`,
                    )
                    .join(" + ")}
                </span>
                <span className="font-num mt-0.5 block text-xs text-muted-foreground">
                  +{formatMacro(combo.protein)} г белка ·{" "}
                  {formatKcal(combo.kcal)} ккал
                </span>
              </span>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Plus className="size-4" aria-hidden />
              </span>
            </button>
          ) : null}

          {offers.map((offer) => (
            <button
              key={offer.foodId}
              type="button"
              disabled={busy || addingKey != null}
              onClick={() =>
                void addPieces(offer.foodId, offer.name, offer.protein, [
                  { foodId: offer.foodId, grams: offer.grams },
                ])
              }
              className="flex min-h-13 w-full items-center justify-between gap-3 rounded-2xl border border-border/75 bg-card px-3.5 py-2.5 text-left transition-[transform,background-color] duration-150 hover:bg-muted/50 active:scale-[0.985] disabled:opacity-60"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold leading-snug">
                  {offer.name}
                </span>
                <span className="font-num mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                  <span>{formatGrams(offer.grams)} г</span>
                  <span className="font-semibold text-[var(--macro-protein)]">
                    +{formatMacro(offer.protein)} г Б
                  </span>
                  <span>{formatKcal(offer.kcal)} ккал</span>
                </span>
              </span>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                <Plus className="size-4" aria-hidden />
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-2 py-3 text-sm text-muted-foreground">
          <p className="leading-relaxed">
            {effectiveKcalBudget <= 60
              ? "По калориям почти впритык — из твоих продуктов ничего не помещается без перебора."
              : "Среди твоих продуктов пока не нашлось подходящего белкового варианта."}
          </p>
          <Link
            href={addHref}
            onClick={onClose}
            className="inline-flex items-center gap-1 font-medium text-primary"
          >
            Выбрать из всех продуктов
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        </div>
      )}
    </SheetFrame>
  );
}

function loggedGrams(date: string, foodId: string): number {
  const day = readCachedDay(date);
  if (!day) {
    return 0;
  }
  let grams = 0;
  for (const meal of day.meals) {
    for (const item of meal.items) {
      if (item.food_id === foodId) {
        grams += item.grams;
      }
    }
  }
  return grams;
}

function readFoodLists(): { recent: Food[]; favorites: Food[]; all: Food[] } {
  return {
    recent: parseFoodList(peekJson(foodsApiUrl("recent"))),
    favorites: parseFoodList(peekJson(foodsApiUrl("favorites"))),
    all: parseFoodList(peekJson(foodsApiUrl("all"))),
  };
}

function buildCandidates(
  recent: Food[],
  favorites: Food[],
  all: Food[],
): ProteinCloseCandidate[] {
  const rank = new Map(recent.map((food, index) => [food.id, index]));
  const byId = new Map<string, Food>();
  for (const food of [...all, ...favorites, ...recent]) {
    byId.set(food.id, food);
  }
  return [...byId.values()].map((food) => ({
    id: food.id,
    name: food.name,
    proteinPer100: food.protein_per_100,
    fatPer100: food.fat_per_100,
    carbsPer100: food.carbs_per_100,
    kcalPer100: food.kcal_per_100,
    portionGrams: quickAddGrams(food),
    favorite: food.is_favorite,
    recentRank: rank.get(food.id) ?? null,
  }));
}
