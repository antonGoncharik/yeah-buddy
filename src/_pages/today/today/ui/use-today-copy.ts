"use client";

import type { Dispatch, SetStateAction } from "react";
import type { DayWithMeals } from "@/entities/day";
import {
  applyRemainingFromCache,
  copyMealsFrom,
  daysUrl,
  isTempId,
  optimisticCreatedDay,
  peekTemplate,
  previousIsoDate,
  readCachedDay,
  readRecipes,
  recipeFromTemplate,
  withCopiedDayTargets,
  withDayOptimistic,
  writeDayResponse,
} from "@/entities/day";
import { readMealTemplatePayload, writeCachedTemplate } from "@/entities/food";
import type { DayType, MealType, NamedMealHint } from "@/entities/nutrition";
import { mealExistsReplace } from "@/entities/nutrition";
import {
  isRecord,
  patchJson,
  peekJson,
  postJson,
  writeJson,
} from "@/shared/api";
import {
  DAY_EXISTS_REPLACE,
  LOAD_FAILED,
  MEAL_TEMPLATE_FILL_CONFIRM,
  MEAL_TEMPLATE_FILL_PROMPT,
  MEAL_TEMPLATE_FILL_SKIP,
  reportActionError,
  saveDayTemplateReplace,
} from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { useConfirm } from "@/shared/ui/confirm-provider";
import {
  copyNotFoundMessage,
  postCopyWithConflict,
} from "./today-copy-request";
import { useTodayNamedMeals } from "./use-today-named";

const MEAL_TEMPLATE_PROMPT_MAX_AGE_DAYS = 7;

export function useTodayCopy({
  viewOnly,
  date,
  day,
  accountAgeDays,
  mealTemplateFillPromptDismissed,
  onDismissMealTemplatePrompt,
  setBusy,
  setNamedMeals,
}: {
  viewOnly: boolean;
  date: string;
  day: DayWithMeals | null;
  accountAgeDays: number | null;
  mealTemplateFillPromptDismissed: boolean;
  onDismissMealTemplatePrompt: () => void;
  setBusy: Dispatch<SetStateAction<boolean>>;
  setNamedMeals: Dispatch<SetStateAction<NamedMealHint[]>>;
}) {
  const confirm = useConfirm();
  const named = useTodayNamedMeals({
    viewOnly,
    date,
    setNamedMeals,
    setBusy,
  });

  async function runReplaceCopy({
    needsConfirm,
    message,
    post,
    treat404,
    optimistic,
  }: {
    needsConfirm: boolean;
    message: string;
    post: (replace: boolean) => Promise<unknown>;
    treat404?: boolean;
    optimistic: DayWithMeals | null;
  }) {
    if (viewOnly) {
      return;
    }

    let replace = false;
    if (needsConfirm) {
      const ok = await confirm({
        message,
        confirmLabel: "Заменить",
        cancelLabel: "Оставить",
        destructive: true,
      });
      if (!ok) {
        return;
      }
      replace = true;
    }

    haptic("commit");
    const runPost = async (replaceFlag: boolean) => {
      try {
        return await postCopyWithConflict(post, replaceFlag, confirm, message);
      } catch (caught) {
        const notFound = treat404 ? copyNotFoundMessage(caught) : null;
        if (notFound) {
          haptic("warn");
          throw new Error(notFound);
        }
        haptic("error");
        throw caught;
      }
    };

    if (optimistic) {
      await withDayOptimistic(date, optimistic, async () => {
        const result = await runPost(replace);
        if (!result) {
          return "revert";
        }
        const next = writeDayResponse(date, result.data);
        haptic("success");
        return next ?? "keep";
      });
      return;
    }

    setBusy(true);
    try {
      const result = await runPost(replace);
      if (!result) {
        return;
      }
      writeDayResponse(date, result.data);
      haptic("success");
    } catch (caught) {
      reportActionError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setBusy(false);
    }
  }

  async function dismissMealTemplatePrompt(): Promise<void> {
    onDismissMealTemplatePrompt();
    try {
      await patchJson("/api/settings", {
        meal_template_fill_prompt_dismissed: true,
      });
    } catch {
      // Local dismiss still avoids repeat prompts this session.
    }
  }

  function dayHasNoFood(): boolean {
    return !day?.meals.some((meal) => meal.items.length > 0);
  }

  async function maybeConfirmTemplateFill(): Promise<boolean> {
    if (
      mealTemplateFillPromptDismissed ||
      accountAgeDays == null ||
      accountAgeDays > MEAL_TEMPLATE_PROMPT_MAX_AGE_DAYS ||
      !dayHasNoFood()
    ) {
      return true;
    }

    const ok = await confirm({
      message: MEAL_TEMPLATE_FILL_PROMPT,
      confirmLabel: MEAL_TEMPLATE_FILL_CONFIRM,
      cancelLabel: MEAL_TEMPLATE_FILL_SKIP,
    });
    await dismissMealTemplatePrompt();
    return ok;
  }

  async function fillFromTemplate(url: string, mealType?: MealType) {
    if (viewOnly || !day || isTempId(day.id)) {
      return;
    }

    if (!(await maybeConfirmTemplateFill())) {
      return;
    }

    const optimistic = applyRemainingFromCache(day, mealType);
    haptic("commit");
    if (optimistic) {
      await withDayOptimistic(date, optimistic, async () => {
        const data = await postJson(url, {});
        const next = writeDayResponse(date, data);
        haptic("success");
        return next ?? "keep";
      });
      return;
    }

    setBusy(true);
    try {
      const data = await postJson(url, {});
      writeDayResponse(date, data);
      haptic("success");
    } catch (caught) {
      haptic("error");
      reportActionError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setBusy(false);
    }
  }

  async function saveDayAsTemplate(dayId: string) {
    if (viewOnly || !day || isTempId(day.id) || day.id !== dayId) {
      return;
    }

    const dayType: DayType = day.is_training_day ? "training" : "rest";
    const recipes = readRecipes(peekJson(daysUrl(date)));
    const recipe = dayType === "training" ? recipes.training : recipes.rest;
    const cached = peekTemplate(dayType);
    const hasTemplate =
      recipe.length > 0 || Boolean(cached && cached.items.length > 0);
    if (hasTemplate) {
      const ok = await confirm({
        message: saveDayTemplateReplace(day.is_training_day),
        confirmLabel: "Заменить",
        cancelLabel: "Оставить",
        destructive: true,
      });
      if (!ok) {
        return;
      }
    }

    haptic("commit");
    setBusy(true);
    try {
      const data = await postJson(`/api/days/${dayId}/save-template`, {});
      const template = readMealTemplatePayload(data);
      if (template) {
        writeCachedTemplate(dayType, template);
        const url = daysUrl(date);
        const current = peekJson(url);
        if (isRecord(current)) {
          const recipes = readRecipes(current);
          writeJson(url, {
            ...current,
            recipes: {
              ...recipes,
              [dayType]: recipeFromTemplate(template),
            },
          });
        }
      }
      haptic("success");
    } catch (caught) {
      haptic("error");
      reportActionError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setBusy(false);
    }
  }

  async function copyYesterday() {
    const source = readCachedDay(previousIsoDate(date));
    const base =
      day ??
      (source
        ? withCopiedDayTargets(
            optimisticCreatedDay(
              date,
              source.is_training_day ? "training" : "rest",
            ),
            source,
          )
        : optimisticCreatedDay(date, "rest"));
    await runReplaceCopy({
      needsConfirm: Boolean(day),
      message: DAY_EXISTS_REPLACE,
      treat404: true,
      optimistic: source ? copyMealsFrom(base, source) : null,
      post: (replaceFlag) =>
        postJson("/api/days/copy-yesterday", { date, replace: replaceFlag }),
    });
  }

  async function copyMealFromDate(
    mealId: string,
    mealType: MealType,
    sourceDate: string,
  ) {
    const current = day?.meals.find((meal) => meal.id === mealId);
    const source = readCachedDay(sourceDate);
    await runReplaceCopy({
      needsConfirm: Boolean(current && current.items.length > 0),
      message: mealExistsReplace(mealType),
      treat404: true,
      optimistic: day && source ? copyMealsFrom(day, source, mealType) : null,
      post: (replaceFlag) =>
        postJson(`/api/meals/${mealId}/copy`, {
          sourceDate,
          replace: replaceFlag,
        }),
    });
  }

  async function applyNamedMeal(
    mealId: string,
    mealType: MealType,
    namedMealId: string,
  ) {
    const current = day?.meals.find((meal) => meal.id === mealId);
    await runReplaceCopy({
      needsConfirm: Boolean(current && current.items.length > 0),
      message: mealExistsReplace(mealType),
      optimistic: null,
      post: (replaceFlag) =>
        postJson(`/api/meals/${mealId}/copy-named`, {
          namedMealId,
          replace: replaceFlag,
        }),
    });
  }

  return {
    copyYesterday,
    copyMealFromDate,
    applyNamedMeal,
    saveNamedMeal: named.saveNamedMeal,
    deleteNamedMeal: named.deleteNamedMeal,
    shareMeal: named.shareMeal,
    shareNamedMeal: named.shareNamedMeal,
    saveDayAsTemplate,
    fillDayFromTemplate: (dayId: string) =>
      fillFromTemplate(`/api/days/${dayId}/fill-template`),
    fillMealFromTemplate: (mealId: string) =>
      fillFromTemplate(
        `/api/meals/${mealId}/fill-template`,
        mealTypeOf(day, mealId),
      ),
  };
}

function mealTypeOf(
  day: DayWithMeals | null,
  mealId: string,
): MealType | undefined {
  return day?.meals.find((meal) => meal.id === mealId)?.meal_type;
}
