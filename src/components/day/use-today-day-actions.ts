"use client";

import { useCallback } from "react";

import { useConfirm } from "@/components/layout/confirm-provider";
import { useUndoToast } from "@/components/layout/undo-toast-provider";
import { ApiError, mutateJson, patchJson, peekJson } from "@/lib/api-cache";
import {
  daysUrl,
  optimisticCreatedDay,
  peekTemplate,
  readCachedDay,
  targetsFromCache,
  withDayOptimistic,
  writeDayResponse,
} from "@/lib/day/cache";
import type { DayWithMeals } from "@/lib/day/map";
import {
  mealItemRestoreBody,
  restoredMealItem,
} from "@/lib/day/meal-item-restore";
import {
  dayCreateClientIds,
  isTempId,
  replaceItemsFromTemplate,
  withAddedItem,
  withBodyWeight,
  withDayType,
  withRemovedItem,
  withReplacedItem,
  withWaist,
} from "@/lib/day/optimistic";
import { mealsMatchRecipe } from "@/lib/day/remaining";
import { readDay, readRecipes } from "@/lib/day/today-payload";
import { readMealItemPayload } from "@/lib/meal/parse";
import {
  LOAD_FAILED,
  MEAL_UNDO_ACTION,
  mealRemovedUndoMessage,
  switchDayTypeMessage,
} from "@/lib/messages";
import { queueMutate } from "@/lib/offline-mutate";
import { haptic } from "@/lib/telegram/haptic";
import type { DayType, MealItem } from "@/lib/types";

export function useTodayDayActions({
  viewOnly,
  date,
  day,
}: {
  viewOnly: boolean;
  date: string;
  day: DayWithMeals | null;
}) {
  const confirm = useConfirm();
  const showUndo = useUndoToast();

  const createDay = useCallback(
    async (dayType: DayType) => {
      if (viewOnly) {
        return;
      }

      haptic("commit");
      const optimistic = optimisticCreatedDay(date, dayType);
      await withDayOptimistic(date, optimistic, async () => {
        try {
          const data = await queueMutate({
            method: "POST",
            url: "/api/days",
            body: { date, dayType },
            cacheUrls: [daysUrl(date)],
            clientIds: dayCreateClientIds(optimistic),
          });
          if (data == null) {
            return "keep";
          }
          const next = writeDayResponse(date, data);
          if (!next) {
            throw new Error(LOAD_FAILED);
          }
          return "keep";
        } catch (caught) {
          if (caught instanceof ApiError && caught.status === 409) {
            const data = await mutateJson(daysUrl(date));
            const next = writeDayResponse(date, data);
            if (!next) {
              throw new Error(LOAD_FAILED);
            }
            return "keep";
          }
          throw caught;
        }
      });
    },
    [date, viewOnly],
  );

  async function switchType(dayType: DayType) {
    if (viewOnly || !day || isTempId(day.id)) {
      return;
    }

    if (day.is_training_day === (dayType === "training")) {
      return;
    }

    const hasFood = day.meals.some((meal) => meal.items.length > 0);
    const recipes = readRecipes(peekJson(daysUrl(date)));
    const currentRecipe = day.is_training_day ? recipes.training : recipes.rest;
    const swap = mealsMatchRecipe(day.meals, currentRecipe);
    const template = peekTemplate(dayType);
    const canSwapMeals = Boolean(hasFood && swap && template);

    let replaceMeals = canSwapMeals;
    if (hasFood) {
      if (canSwapMeals) {
        const useTemplate = await confirm({
          message: switchDayTypeMessage({
            toTraining: dayType === "training",
            canSwapMeals: true,
          }),
          confirmLabel: "Подставить из шаблона",
          cancelLabel: "Только цели",
        });
        replaceMeals = useTemplate;
      } else {
        const ok = await confirm({
          message: switchDayTypeMessage({
            toTraining: dayType === "training",
            canSwapMeals: false,
          }),
          confirmLabel: "Сменить",
          cancelLabel: "Отмена",
        });
        if (!ok) {
          return;
        }
        replaceMeals = false;
      }
    }

    let optimistic = withDayType(day, dayType, targetsFromCache(dayType));
    if (replaceMeals && template) {
      optimistic = replaceItemsFromTemplate(optimistic, template);
    }

    await withDayOptimistic(date, optimistic, async () => {
      const data = await patchJson(`/api/days/${day.id}`, {
        dayType,
        replaceMeals,
      });
      const next = writeDayResponse(date, data);
      return next ?? "keep";
    });
  }

  async function saveWaist(value: number | null) {
    if (viewOnly || !day || isTempId(day.id)) {
      return;
    }

    await withDayOptimistic(date, withWaist(day, value), async () => {
      const data = await queueMutate({
        method: "PATCH",
        url: `/api/days/${day.id}`,
        body: { waistCm: value },
        cacheUrls: [daysUrl(date)],
      });
      if (data == null) {
        return "keep";
      }
      const next = readDay(data);
      if (!next) {
        throw new Error(LOAD_FAILED);
      }
      return next;
    });
  }

  async function saveBodyWeight(value: number | null) {
    if (viewOnly || !day || isTempId(day.id)) {
      return;
    }

    await withDayOptimistic(date, withBodyWeight(day, value), async () => {
      const data = await queueMutate({
        method: "PATCH",
        url: `/api/days/${day.id}`,
        body: { bodyWeight: value },
        cacheUrls: [daysUrl(date)],
      });
      if (data == null) {
        return "keep";
      }
      const next = readDay(data);
      if (!next) {
        throw new Error(LOAD_FAILED);
      }
      return next;
    });
  }

  async function deleteItem(item: MealItem) {
    if (viewOnly || !day) {
      return;
    }

    const ok = await confirm({
      message: "Убрать продукт?",
      confirmLabel: "Убрать",
      cancelLabel: "Оставить",
      destructive: true,
    });
    if (!ok) {
      return;
    }

    const snapshot = item;
    const restoreBody = mealItemRestoreBody(snapshot);
    const mealId = snapshot.meal_id;

    haptic("commit");
    await withDayOptimistic(date, withRemovedItem(day, item.id), async () => {
      await queueMutate({
        method: "DELETE",
        url: `/api/meal-items/${item.id}`,
        body: null,
        cacheUrls: [daysUrl(date)],
        clientIds: isTempId(item.id) ? [item.id] : undefined,
      });
      return "keep";
    });

    if (restoreBody) {
      showUndo({
        message: mealRemovedUndoMessage(snapshot.name_snapshot),
        actionLabel: MEAL_UNDO_ACTION,
        onUndo: async () => {
          if (viewOnly) {
            return;
          }
          haptic("tap");
          await restoreRemovedItem(date, mealId, snapshot, restoreBody);
        },
      });
    }
  }

  return { createDay, switchType, saveBodyWeight, saveWaist, deleteItem };
}

async function restoreRemovedItem(
  date: string,
  mealId: string,
  snapshot: MealItem,
  body: NonNullable<ReturnType<typeof mealItemRestoreBody>>,
): Promise<void> {
  const temp = restoredMealItem({ ...snapshot, meal_id: mealId });
  const current = readCachedDay(date);
  if (!current) {
    await queueMutate({
      method: "POST",
      url: `/api/meals/${mealId}/items`,
      body,
      cacheUrls: [daysUrl(date)],
      clientIds: [temp.id],
    });
    return;
  }

  await withDayOptimistic(
    date,
    withAddedItem(current, mealId, temp),
    async () => {
      const data = await queueMutate({
        method: "POST",
        url: `/api/meals/${mealId}/items`,
        body,
        cacheUrls: [daysUrl(date)],
        clientIds: [temp.id],
      });
      const saved = readMealItemPayload(data);
      const latest = readCachedDay(date);
      if (saved && latest) {
        return withReplacedItem(latest, temp.id, saved);
      }
      return latest ?? "keep";
    },
  );
}
