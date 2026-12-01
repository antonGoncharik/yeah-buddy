"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { appendFoodHrefSegment, quickAddGrams } from "@/entities/food";
import type { Food } from "@/entities/nutrition";
import { cn, LOAD_FAILED, reportActionError } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { buttonVariants } from "@/shared/ui/button";
import { StickyActions } from "@/shared/ui/sticky-actions";
import {
  FoodPicker,
  FrequentFoodChips,
  useFrequentFoods,
} from "@/widgets/foods/@x/day";
import { addMealItemGrams } from "./grams-save";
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
  const [addingId, setAddingId] = useState<string | null>(null);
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
    if (!quickAdd || addingId) {
      return;
    }
    setAddingId(food.id);
    try {
      await addMealItemGrams({
        date: quickAdd.date,
        mealId: quickAdd.mealId,
        food,
        grams,
      });
      haptic("success");
      router.replace(quickAdd.doneHref);
    } catch (caught) {
      haptic("error");
      reportActionError(caught instanceof Error ? caught.message : LOAD_FAILED);
      setAddingId(null);
    }
  }

  async function pickFood(food: Food) {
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

    setAddingId(food.id);
    try {
      await addMealItemGrams({
        date: quickAdd.date,
        mealId: quickAdd.mealId,
        food,
        grams,
      });
      haptic("success");
      router.replace(quickAdd.doneHref);
    } catch (caught) {
      haptic("error");
      reportActionError(caught instanceof Error ? caught.message : LOAD_FAILED);
      setAddingId(null);
    }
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
        onSelectFood={quickAdd ? pickFood : undefined}
        onCatalogAdded={(food) => void pickFood(food)}
        listClassName="pb-24"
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
            <Link
              href={newFoodHref}
              className={cn(buttonVariants(), "h-14 w-full gap-2 text-lg")}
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
