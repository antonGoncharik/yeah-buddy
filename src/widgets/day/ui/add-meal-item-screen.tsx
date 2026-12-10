"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import {
  appendFoodHrefSegment,
  quickAddGrams,
  quickAddPortionLabel,
} from "@/entities/food";
import type { Food } from "@/entities/nutrition";
import { calcMacrosFromPer100, formatGrams } from "@/entities/nutrition";
import { cn, LOAD_FAILED, reportActionError } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button, buttonVariants } from "@/shared/ui/button";
import { StickyActions } from "@/shared/ui/sticky-actions";
import { useUndoToast } from "@/shared/ui/undo-toast-provider";
import {
  FoodPicker,
  FrequentFoodChips,
  useFrequentFoods,
} from "@/widgets/foods/@x/day";
import { addedMealDoneLabel } from "./added-meal-label";
import { addMealItemGrams, removeMealItem } from "./grams-save";
import { MealLogActions } from "./meal-log-actions";
import { MealMemoryChips } from "./meal-memory-chips";

export function AddMealItemScreen({
  foodHrefBase,
  newFoodHref,
  lumpHrefBase,
  plateHref,
  dictateHref,
  aiText = false,
  quickAdd,
  startScan = false,
}: {
  foodHrefBase: string;
  newFoodHref: string;
  lumpHrefBase?: string;
  plateHref?: string;
  dictateHref?: string;
  aiText?: boolean;
  quickAdd?: {
    mealId: string;
    date: string;
    doneHref: string;
  };
  startScan?: boolean;
}) {
  const router = useRouter();
  const undo = useUndoToast();
  const [addingId, setAddingId] = useState<string | null>(null);
  const [added, setAdded] = useState({ count: 0, kcal: 0 });
  const frequentFoods = useFrequentFoods(10);

  const consumeScanParam = useCallback(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("scan")) {
      return;
    }
    url.searchParams.delete("scan");
    const next = `${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState(null, "", next);
  }, []);

  async function addPortion(
    food: Pick<
      Food,
      | "id"
      | "name"
      | "protein_per_100"
      | "fat_per_100"
      | "carbs_per_100"
      | "kcal_per_100"
    >,
    grams: number,
  ) {
    if (!quickAdd || addingId) {
      return;
    }
    setAddingId(food.id);
    try {
      const itemId = await addMealItemGrams({
        date: quickAdd.date,
        mealId: quickAdd.mealId,
        food,
        grams,
      });
      const kcal = calcMacrosFromPer100(
        {
          protein: food.protein_per_100,
          fat: food.fat_per_100,
          carbs: food.carbs_per_100,
          kcal: food.kcal_per_100,
        },
        grams,
      ).kcal;
      haptic("success");
      setAdded((current) => ({
        count: current.count + 1,
        kcal: current.kcal + kcal,
      }));
      if (itemId) {
        const date = quickAdd.date;
        undo({
          message: `${food.name} · ${formatGrams(grams)} г`,
          actionLabel: "Вернуть",
          onUndo: async () => {
            await removeMealItem({ date, itemId });
            setAdded((current) => ({
              count: Math.max(0, current.count - 1),
              kcal: Math.max(0, current.kcal - kcal),
            }));
          },
        });
      }
    } catch (caught) {
      haptic("error");
      reportActionError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setAddingId(null);
    }
  }

  async function pickLogged(
    food: Pick<
      Food,
      | "id"
      | "name"
      | "protein_per_100"
      | "fat_per_100"
      | "carbs_per_100"
      | "kcal_per_100"
    >,
    grams: number,
  ) {
    await addPortion(food, grams);
  }

  function pickFood(food: Food) {
    const href = appendFoodHrefSegment(foodHrefBase, food.id);
    if (!quickAdd || addingId) {
      router.push(href);
      return;
    }
    const grams = quickAddGrams(food);
    if (grams == null) {
      router.push(href);
      return;
    }
    void addPortion(food, grams);
  }

  const textLog =
    aiText && quickAdd
      ? {
          date: quickAdd.date,
          mealId: quickAdd.mealId,
          busy: addingId != null,
        }
      : undefined;

  return (
    <>
      {quickAdd ? (
        <MealMemoryChips
          date={quickAdd.date}
          mealId={quickAdd.mealId}
          addingId={addingId}
          onPick={(food, grams) => void pickLogged(food, grams)}
        />
      ) : null}
      {frequentFoods.length > 0 ? (
        <div className="screen-pad-x flex flex-col gap-2">
          <p className="text-xs font-medium tracking-tight text-muted-foreground">
            Частые
          </p>
          <FrequentFoodChips
            foods={frequentFoods}
            addingId={addingId}
            onPick={(food) => void pickFood(food)}
          />
        </div>
      ) : null}
      <FoodPicker
        searchPlaceholder="Что съел"
        startScan={startScan}
        showFavoriteOffer
        lumpEmptyHint={Boolean(lumpHrefBase)}
        lumpHref={lumpHrefBase}
        stickyHideWhenSearch={Boolean(lumpHrefBase)}
        onScanConsumed={consumeScanParam}
        hrefForFood={(food) => appendFoodHrefSegment(foodHrefBase, food.id)}
        onQuickAdd={quickAdd ? pickFood : undefined}
        quickAddLabel={quickAdd ? quickAddPortionLabel : undefined}
        quickAddPendingId={addingId}
        onCatalogAdded={(food) => pickFood(food)}
        listClassName={added.count > 0 ? "pb-40" : "pb-24"}
        topSlot={
          <div className="flex flex-col gap-2">
            <MealLogActions
              lumpHrefBase={lumpHrefBase}
              plateHref={plateHref}
              dictateHref={dictateHref}
              textLog={textLog}
            />
          </div>
        }
        stickyActions={
          <StickyActions>
            {quickAdd && added.count > 0 ? (
              <Button
                type="button"
                className="h-14 w-full text-base font-semibold"
                onClick={() => router.push(quickAdd.doneHref)}
              >
                {addedMealDoneLabel(added.count, added.kcal)}
              </Button>
            ) : null}
            <Link
              href={newFoodHref}
              className={cn(
                buttonVariants({
                  variant: added.count > 0 ? "outline" : "default",
                }),
                added.count > 0
                  ? "h-12 w-full gap-2 text-base"
                  : "h-14 w-full gap-2 text-lg",
              )}
            >
              <Plus className="size-5" aria-hidden />
              Новый продукт
            </Link>
          </StickyActions>
        }
      />
    </>
  );
}
