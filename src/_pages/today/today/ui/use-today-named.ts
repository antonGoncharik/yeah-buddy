"use client";

import { useRouter } from "next/navigation";
import type { Dispatch, SetStateAction } from "react";
import { writeCachedNamedMeals } from "@/entities/day";
import type { MealType, NamedMealHint } from "@/entities/nutrition";
import { getMealLabel } from "@/entities/nutrition";
import { packPath, readSharePackPayload } from "@/entities/share";
import { deleteJson, postJson } from "@/shared/api";
import { LOAD_FAILED, reportActionError } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { useConfirm, usePrompt } from "@/shared/ui/confirm-provider";
import { readNamedMealHint } from "./today-copy-request";

export function useTodayNamedMeals({
  viewOnly,
  date,
  setNamedMeals,
  setBusy,
}: {
  viewOnly: boolean;
  date: string;
  setNamedMeals: Dispatch<SetStateAction<NamedMealHint[]>>;
  setBusy: Dispatch<SetStateAction<boolean>>;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const prompt = usePrompt();

  async function saveNamedMeal(mealId: string, mealType: MealType) {
    if (viewOnly) {
      return;
    }

    const name = await prompt({
      message: "Как назвать приём?",
      defaultValue: getMealLabel(mealType),
      confirmLabel: "Сохранить",
      placeholder: "Мой завтрак",
    });
    if (!name) {
      return;
    }

    try {
      const data = await postJson("/api/named-meals", { name, mealId });
      const saved = readNamedMealHint(data);
      if (saved) {
        setNamedMeals((current) => {
          const without = current.filter(
            (meal) =>
              meal.id !== saved.id &&
              meal.name.toLowerCase() !== saved.name.toLowerCase(),
          );
          const next = [...without, saved];
          writeCachedNamedMeals(date, next);
          return next;
        });
      }
      haptic("success");
    } catch (caught) {
      haptic("error");
      reportActionError(caught instanceof Error ? caught.message : LOAD_FAILED);
    }
  }

  async function deleteNamedMeal(namedMealId: string, name: string) {
    if (viewOnly) {
      return;
    }

    const ok = await confirm({
      message: `Удалить «${name}»?`,
      confirmLabel: "Удалить",
      cancelLabel: "Оставить",
      destructive: true,
    });
    if (!ok) {
      return;
    }

    let previous: NamedMealHint[] = [];
    setNamedMeals((current) => {
      previous = current;
      const next = current.filter((meal) => meal.id !== namedMealId);
      writeCachedNamedMeals(date, next);
      return next;
    });
    haptic("commit");

    try {
      await deleteJson(`/api/named-meals/${namedMealId}`);
    } catch (caught) {
      setNamedMeals(previous);
      writeCachedNamedMeals(date, previous);
      haptic("error");
      reportActionError(caught instanceof Error ? caught.message : LOAD_FAILED);
    }
  }

  async function shareMealPack(body: {
    mealId?: string;
    namedMealId?: string;
  }) {
    if (viewOnly) {
      return;
    }

    haptic("commit");
    setBusy(true);
    try {
      const data = await postJson("/api/packs", { kind: "meal", ...body });
      const pack = readSharePackPayload(data);
      if (!pack) {
        throw new Error(LOAD_FAILED);
      }
      router.push(packPath(pack.token, "today"));
      haptic("success");
    } catch (caught) {
      haptic("error");
      reportActionError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setBusy(false);
    }
  }

  return {
    saveNamedMeal,
    deleteNamedMeal,
    shareMeal: (mealId: string) => shareMealPack({ mealId }),
    shareNamedMeal: (namedMealId: string) => shareMealPack({ namedMealId }),
  };
}
