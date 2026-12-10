"use client";

import { Star } from "lucide-react";
import Link from "next/link";
import { useDiaryDensity } from "@/entities/day";
import type { CatalogFood } from "@/entities/food";
import {
  FOOD_STATE_LABELS,
  formatYieldGrams,
  parseFoodYield,
  quickAddPortionLabel,
} from "@/entities/food";
import type { Food } from "@/entities/nutrition";
import { formatKcal, formatMacro } from "@/entities/nutrition";
import { cn } from "@/shared/lib/core";
import { AlignedPair } from "@/shared/ui/aligned-pair";
import { Button } from "@/shared/ui/button";

export type FoodRowData = Pick<
  Food,
  | "name"
  | "brand"
  | "protein_per_100"
  | "fat_per_100"
  | "carbs_per_100"
  | "kcal_per_100"
> &
  Partial<
    Pick<
      Food,
      | "state"
      | "yield_from_g"
      | "yield_to_g"
      | "default_portion_g"
      | "default_portion_label"
    >
  >;

/**
 * Foods as one card of rows, like every other list in the app: name and
 * macros on the left, kcal per 100 g on the right, star to favourite.
 */
export function FoodList({
  foods,
  hrefForFood,
  onSelectFood,
  onQuickAdd,
  quickAddLabel,
  quickAddPendingId = null,
  showFavorite = true,
  onToggleFavorite,
  wrapNames = false,
}: {
  foods: Food[];
  hrefForFood?: (food: Food) => string;
  onSelectFood?: (food: Food) => void;
  /** Meal picker: name opens grams, the side button adds the usual portion. */
  onQuickAdd?: (food: Food) => void;
  quickAddLabel?: (food: Food) => string | null;
  quickAddPendingId?: string | null;
  showFavorite?: boolean;
  onToggleFavorite?: (food: Food) => void;
  /** Full product names (multi-line) instead of a single truncated line. */
  wrapNames?: boolean;
}) {
  const favoriteVisible = showFavorite && onToggleFavorite;
  const { density } = useDiaryDensity();
  const compact = density === "compact";
  const rowClass = cn(
    "flex min-w-0 flex-1 items-center gap-3 text-left transition-colors hover:bg-muted/35",
    compact ? "py-2" : "py-3",
  );

  return (
    <ul className="card-surface animate-rise divide-y divide-border/35 px-4 py-1">
      {foods.map((food) => (
        <li key={food.id} className="flex items-stretch">
          {onQuickAdd && hrefForFood ? (
            <Link href={hrefForFood(food)} className={rowClass}>
              <FoodListBody food={food} wrapNames={wrapNames} />
            </Link>
          ) : onSelectFood ? (
            <button
              type="button"
              className={rowClass}
              onClick={() => onSelectFood(food)}
            >
              <FoodListBody food={food} wrapNames={wrapNames} />
            </button>
          ) : (
            <Link
              href={hrefForFood ? hrefForFood(food) : `/food/${food.id}`}
              className={rowClass}
            >
              <FoodListBody food={food} wrapNames={wrapNames} />
            </Link>
          )}
          {onQuickAdd ? (
            <QuickPortionButton
              food={food}
              label={quickAddLabel?.(food) ?? null}
              pending={quickAddPendingId === food.id}
              onAdd={() => onQuickAdd(food)}
            />
          ) : null}
          {favoriteVisible ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              className="-mr-2 h-auto w-11 self-stretch rounded-xl"
              aria-label={
                food.is_favorite
                  ? "Убрать из избранного"
                  : "Добавить в избранное"
              }
              onClick={() => onToggleFavorite(food)}
            >
              <Star
                className={cn(
                  "size-[1.125rem] text-muted-foreground/60 transition-[transform,fill,color] duration-300 ease-[var(--ease-out-soft)]",
                  food.is_favorite && "scale-110 fill-current text-primary",
                )}
              />
            </Button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function CatalogFoodList({
  foods,
  pendingId,
  onSelectFood,
  wrapNames = true,
}: {
  foods: CatalogFood[];
  pendingId?: string | null;
  onSelectFood: (food: CatalogFood) => void;
  wrapNames?: boolean;
}) {
  const { density } = useDiaryDensity();
  const compact = density === "compact";

  return (
    <ul className="card-surface animate-rise divide-y divide-border/35 px-4 py-1">
      {foods.map((food) => (
        <li key={food.id}>
          <button
            type="button"
            className={cn(
              "flex min-w-0 w-full items-center gap-3 text-left transition-colors hover:bg-muted/35 disabled:opacity-50",
              compact ? "py-2" : "py-3",
            )}
            disabled={pendingId === food.id}
            onClick={() => onSelectFood(food)}
          >
            <FoodListBody food={food} wrapNames={wrapNames} />
          </button>
        </li>
      ))}
    </ul>
  );
}

function QuickPortionButton({
  food,
  label,
  pending,
  onAdd,
}: {
  food: Food;
  label: string | null;
  pending: boolean;
  onAdd: () => void;
}) {
  if (!label) {
    return null;
  }
  return (
    <button
      type="button"
      className="my-1.5 mr-1 inline-flex min-h-11 shrink-0 items-center self-center rounded-xl border border-primary/30 bg-primary/10 px-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary/16 disabled:opacity-50"
      disabled={pending}
      aria-label={`Добавить ${food.name}, ${label}`}
      onClick={onAdd}
    >
      + {label}
    </button>
  );
}

function FoodListBody({
  food,
  wrapNames,
}: {
  food: FoodRowData;
  wrapNames: boolean;
}) {
  const { density } = useDiaryDensity();
  const expanded = density === "expanded";
  const yieldPair = parseFoodYield({
    state: food.state ?? "as_is",
    yield_from_g: food.yield_from_g ?? null,
    yield_to_g: food.yield_to_g ?? null,
  });
  const portion = quickAddPortionLabel({
    default_portion_g: food.default_portion_g ?? null,
    default_portion_label: food.default_portion_label ?? null,
    state: food.state ?? "as_is",
    yield_from_g: food.yield_from_g ?? null,
    yield_to_g: food.yield_to_g ?? null,
  });
  const subtitle = [
    portion,
    yieldPair
      ? `${formatYieldGrams(yieldPair.from_g)} → ${formatYieldGrams(yieldPair.to_g)}`
      : null,
    food.brand,
  ]
    .filter(Boolean)
    .join(" · ");
  // State sits under the kcal so the macro line never gets pushed off-screen.
  const state =
    food.state != null && food.state !== "as_is"
      ? FOOD_STATE_LABELS[food.state].toLowerCase()
      : null;

  return (
    <>
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            "block text-base font-medium",
            wrapNames ? "break-words" : "truncate",
          )}
        >
          {food.name}
        </span>
        {subtitle || expanded ? (
          <span
            className={cn(
              "mt-0.5 block text-xs text-muted-foreground",
              wrapNames ? "break-words" : "truncate",
            )}
          >
            {subtitle ? `${subtitle}${expanded ? " · " : ""}` : null}
            {expanded ? (
              <span className="font-num">
                {`Б ${formatMacro(food.protein_per_100)} · Ж ${formatMacro(food.fat_per_100)} · У ${formatMacro(food.carbs_per_100)}`}
              </span>
            ) : null}
          </span>
        ) : null}
      </span>
      <span className="shrink-0 text-right text-sm text-muted-foreground">
        <AlignedPair
          beside
          className="grid-cols-[3rem_auto]"
          leading={
            <span className="font-num font-semibold text-foreground">
              {formatKcal(food.kcal_per_100)}
            </span>
          }
          trailing={<span className="text-xs">ккал</span>}
        />
        {state ? <span className="block text-xs">{state}</span> : null}
      </span>
    </>
  );
}
