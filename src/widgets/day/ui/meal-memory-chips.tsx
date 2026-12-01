"use client";

import { useEffect, useState } from "react";
import {
  daysUrl,
  isTempId,
  readCachedDay,
  readDay,
  resolveClientIdAlias,
  shiftIsoDate,
} from "@/entities/day";
import { todayOtherMealChips, yesterdayMealChips } from "@/entities/food";
import type { Food, MealItem, MealType } from "@/entities/nutrition";
import { cachedGet, subscribeJson } from "@/shared/api";
import { cn } from "@/shared/lib/core";

type MemoryFood = Pick<
  Food,
  | "id"
  | "name"
  | "protein_per_100"
  | "fat_per_100"
  | "carbs_per_100"
  | "kcal_per_100"
>;

type Chip = MemoryFood & { grams: number; label: string };

export function MealMemoryChips({
  date,
  mealId,
  addingId,
  onPick,
}: {
  date: string;
  mealId: string;
  addingId: string | null;
  onPick: (food: MemoryFood, grams: number) => void;
}) {
  const [groups, setGroups] = useState<{ yesterday: Chip[]; today: Chip[] }>({
    yesterday: [],
    today: [],
  });

  useEffect(() => {
    let cancelled = false;
    const yesterday = shiftIsoDate(date, -1);
    const refresh = () => {
      if (!cancelled) {
        setGroups(chipsFor(date, mealId));
      }
    };
    refresh();
    void Promise.all([
      cachedGet(daysUrl(date), (data) => readDay(data) != null).catch(
        () => undefined,
      ),
      cachedGet(daysUrl(yesterday), (data) => readDay(data) != null).catch(
        () => undefined,
      ),
    ]).then(refresh);
    const dayUrl = daysUrl(date);
    const yesterdayUrl = daysUrl(yesterday);
    const unsubscribe = subscribeJson((url) => {
      if (url === dayUrl || url === yesterdayUrl) {
        refresh();
      }
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [date, mealId]);

  if (groups.yesterday.length === 0 && groups.today.length === 0) {
    return null;
  }

  return (
    <div className="screen-pad-x flex flex-col gap-3">
      <ChipGroup
        title="Вчера в этом приёме"
        chips={groups.yesterday}
        addingId={addingId}
        onPick={onPick}
      />
      <ChipGroup
        title="Сегодня в других приёмах"
        chips={groups.today}
        addingId={addingId}
        onPick={onPick}
      />
    </div>
  );
}

function ChipGroup({
  title,
  chips,
  addingId,
  onPick,
}: {
  title: string;
  chips: Chip[];
  addingId: string | null;
  onPick: (food: MemoryFood, grams: number) => void;
}) {
  if (chips.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium tracking-tight text-muted-foreground">
        {title}
      </p>
      <div className="flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {chips.map((chip) => {
          const pending = addingId === chip.id;
          return (
            <button
              key={`${title}-${chip.id}`}
              type="button"
              disabled={addingId != null}
              onClick={() => onPick(chip, chip.grams)}
              className={cn(
                "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-border/60 bg-card px-3 py-2 text-[0.9375rem] font-medium text-foreground shadow-[0_1px_2px_oklch(0.24_0.03_50/4%)] transition-[transform,background-color,border-color] duration-200 ease-[var(--ease-out-soft)]",
                "hover:border-border hover:bg-muted/50 active:scale-[0.97] disabled:opacity-50 motion-reduce:transition-none",
                pending && "opacity-70",
              )}
            >
              {pending ? (
                "…"
              ) : (
                <>
                  <span>{chip.name}</span>
                  <span className="font-num rounded-md bg-muted/80 px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                    {chip.grams} г
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function resolveMeal(
  today: ReturnType<typeof readCachedDay>,
  mealId: string,
): NonNullable<ReturnType<typeof readCachedDay>>["meals"][number] | null {
  const meals = today?.meals ?? [];
  const direct = meals.find((item) => item.id === mealId);
  if (direct) {
    return direct;
  }
  const aliased = resolveClientIdAlias(mealId);
  if (aliased !== mealId) {
    const mapped = meals.find((item) => item.id === aliased);
    if (mapped) {
      return mapped;
    }
  }
  if (isTempId(mealId)) {
    const stillTemp = meals.find((item) => item.id === mealId);
    if (stillTemp) {
      return stillTemp;
    }
  }
  return null;
}

function chipsFor(
  date: string,
  mealId: string,
): { yesterday: Chip[]; today: Chip[] } {
  const today = readCachedDay(date);
  const prior = readCachedDay(shiftIsoDate(date, -1));
  const meal = resolveMeal(today, mealId);
  if (!meal) {
    return { yesterday: [], today: [] };
  }
  const foods = new Map<string, MemoryFood>();
  for (const item of [...(today?.meals ?? []), ...(prior?.meals ?? [])].flatMap(
    (row) => row.items,
  )) {
    if (item.food_id) {
      foods.set(item.food_id, foodFromItem(item));
    }
  }
  return {
    yesterday: withFoods(
      yesterdayMealChips({
        mealType: meal.meal_type,
        todayFoodIds: foodIds(meal),
        yesterday: prior ? memoryItems(prior.meals) : [],
      }),
      foods,
    ),
    today: withFoods(
      todayOtherMealChips({
        mealType: meal.meal_type,
        today: memoryItems(today?.meals ?? []),
      }),
      foods,
    ),
  };
}

function memoryItems(
  meals: ReadonlyArray<{
    meal_type: MealType;
    items: ReadonlyArray<{
      food_id: string | null;
      name_snapshot: string;
      grams: number;
    }>;
  }>,
) {
  return meals.flatMap((row) =>
    row.items.map((item) => ({
      foodId: item.food_id,
      name: item.name_snapshot,
      grams: item.grams,
      mealType: row.meal_type,
    })),
  );
}

function foodIds(meal: { items: ReadonlyArray<{ food_id: string | null }> }) {
  return meal.items.flatMap((item) => (item.food_id ? [item.food_id] : []));
}

function withFoods(
  chips: Array<{ foodId: string; grams: number; label: string }>,
  foods: Map<string, MemoryFood>,
): Chip[] {
  return chips.flatMap((chip) => {
    const food = foods.get(chip.foodId);
    return food ? [{ ...food, grams: chip.grams, label: chip.label }] : [];
  });
}

function foodFromItem(item: MealItem): MemoryFood {
  return {
    id: item.food_id ?? "",
    name: item.name_snapshot,
    protein_per_100: item.per_100_snapshot.protein,
    fat_per_100: item.per_100_snapshot.fat,
    carbs_per_100: item.per_100_snapshot.carbs,
    kcal_per_100: item.per_100_snapshot.kcal,
  };
}
