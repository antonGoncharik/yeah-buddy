"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  fitGramsConfirm,
  readCachedTemplate,
  readMealTemplatePayload,
  readMealTemplatesPayload,
  withRemovedTemplateItem,
  withTemplateItemGrams,
  writeCachedTemplate,
} from "@/entities/food";
import type {
  DayType,
  MealTemplateDetail,
  MealTemplateItemView,
  MealType,
} from "@/entities/nutrition";
import {
  calcKcalFromMacros,
  defaultMacroGoals,
  isMealVisible,
  sumMealItems,
  visibleMealTypes,
} from "@/entities/nutrition";
import type { UserSettings } from "@/entities/user";
import { readSettingsPayload } from "@/entities/user";
import {
  cachedGet,
  deleteJson,
  patchJson,
  postJson,
  writeJson,
} from "@/shared/api";
import {
  LOAD_FAILED,
  subscribeActionError,
  useFirstLoad,
} from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { useConfirm } from "@/shared/ui/confirm-provider";
import { useDayMood } from "@/shared/ui/day-mood";
import { saveTemplateItemGrams } from "@/widgets/day";

export function useMealTemplateScreen(dayType: DayType) {
  const confirm = useConfirm();
  const { setMood } = useDayMood();
  const [template, setTemplate] = useState<MealTemplateDetail | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const { loading, begin, done } = useFirstLoad();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fitting, setFitting] = useState(false);
  const isTrainingDay = dayType === "training";
  const loadGen = useRef(0);

  const load = useCallback(async () => {
    const gen = ++loadGen.current;
    begin();
    setError(null);
    const showCached = () => {
      if (gen === loadGen.current) {
        done(true);
      }
    };

    try {
      const [templateOk] = await Promise.all([
        cachedGet(
          `/api/meal-templates/${dayType}`,
          (data) => {
            if (gen !== loadGen.current) {
              return true;
            }
            const loaded = readTemplate(data);
            if (!loaded) {
              return false;
            }
            setTemplate(loaded);
            return true;
          },
          showCached,
        ).then(
          () => true,
          () => false,
        ),
        cachedGet(
          "/api/settings",
          (data) => {
            if (gen !== loadGen.current) {
              return true;
            }
            const loaded = readSettings(data);
            if (!loaded) {
              return false;
            }
            setSettings(loaded);
            return true;
          },
          showCached,
        ).then(
          () => true,
          () => false,
        ),
      ]);

      if (gen !== loadGen.current) {
        return;
      }

      if (!templateOk) {
        setError(LOAD_FAILED);
        done(false);
        return;
      }

      done(true);
    } catch {
      if (gen !== loadGen.current) {
        return;
      }
      setError(LOAD_FAILED);
      done(false);
    }
  }, [begin, dayType, done]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => subscribeActionError(setError), []);

  useEffect(() => {
    setMood(dayType);
    return () => setMood(null);
  }, [dayType, setMood]);

  const mealTypes = useMemo(
    () => visibleMealTypes(isTrainingDay),
    [isTrainingDay],
  );

  const visibleItems = useMemo(() => {
    if (!template) {
      return [];
    }
    return template.items.filter((item) =>
      isMealVisible(item.meal_type, isTrainingDay),
    );
  }, [isTrainingDay, template]);

  const fact = useMemo(() => sumMealItems(visibleItems), [visibleItems]);

  const targets = useMemo(() => {
    const fallback = defaultMacroGoals(isTrainingDay ? "training" : "rest");
    const protein =
      (isTrainingDay ? settings?.training_protein : settings?.rest_protein) ??
      fallback.protein;
    const fat =
      (isTrainingDay ? settings?.training_fat : settings?.rest_fat) ??
      fallback.fat;
    const carbs =
      (isTrainingDay ? settings?.training_carbs : settings?.rest_carbs) ??
      fallback.carbs;

    return {
      target_protein: protein,
      target_fat: fat,
      target_carbs: carbs,
      target_kcal: calcKcalFromMacros(protein, fat, carbs),
    };
  }, [isTrainingDay, settings]);

  async function deleteItem(item: MealTemplateItemView) {
    const ok = await confirm({
      message: "Убрать продукт?",
      confirmLabel: "Убрать",
      cancelLabel: "Оставить",
      destructive: true,
    });
    if (!ok) {
      return;
    }

    if (!template) {
      return;
    }

    const previous = template;
    const next = withRemovedTemplateItem(template, item.id);
    setTemplate(next);
    writeCachedTemplate(dayType, next);
    haptic("commit");

    try {
      await deleteJson(`/api/meal-template-items/${item.id}`);
    } catch (caught) {
      setTemplate(previous);
      writeCachedTemplate(dayType, previous);
      haptic("error");
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    }
  }

  async function reorderItems(mealType: MealType, itemIds: string[]) {
    if (!template || busy) {
      return;
    }

    const previous = template;
    const currentMeal = previous.items.filter(
      (item) => item.meal_type === mealType,
    );
    const reordered = itemIds.flatMap((id) => {
      const row = currentMeal.find((item) => item.id === id);
      return row ? [row] : [];
    });
    if (reordered.length !== currentMeal.length) {
      return;
    }

    const next = {
      ...previous,
      items: [
        ...previous.items.filter((item) => item.meal_type !== mealType),
        ...reordered,
      ],
    };
    setTemplate(next);
    setBusy(true);
    setError(null);

    try {
      const data = await patchJson(`/api/meal-templates/${dayType}/items`, {
        mealType,
        itemIds,
      });
      const loaded = readTemplate(data);
      if (loaded) {
        setTemplate(loaded);
        writeJson(`/api/meal-templates/${dayType}`, { template: loaded });
      }
    } catch (caught) {
      setTemplate(previous);
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setBusy(false);
    }
  }

  async function saveItemGrams(itemId: string, grams: number) {
    if (!template) {
      return;
    }
    const previous = template;
    setTemplate(withTemplateItemGrams(previous, itemId, grams));
    try {
      await saveTemplateItemGrams(dayType, itemId, grams);
      const cached = readCachedTemplate(dayType);
      if (!cached) {
        return;
      }
      const saved = cached.items.find((row) => row.id === itemId);
      if (!saved || saved.grams !== grams) {
        setTemplate(cached);
        throw new Error("Не сохранилось.");
      }
      setTemplate(cached);
    } catch (caught) {
      setTemplate(previous);
      throw caught instanceof Error ? caught : new Error(LOAD_FAILED);
    }
  }

  async function fitGrams() {
    if (!template || busy || fitting) {
      return;
    }
    const ok = await confirm({
      message: fitGramsConfirm(1),
      confirmLabel: "Подогнать",
      cancelLabel: "Оставить",
    });
    if (!ok) {
      return;
    }

    setFitting(true);
    setError(null);
    try {
      const data = await postJson("/api/meal-templates/fit", { dayType });
      const list = readMealTemplatesPayload(data);
      const loaded = list?.find((row) => row.day_type === dayType) ?? null;
      if (!loaded) {
        throw new Error(LOAD_FAILED);
      }
      setTemplate(loaded);
      writeCachedTemplate(dayType, loaded);
      writeJson(`/api/meal-templates/${dayType}`, { template: loaded });
      writeJson("/api/meal-templates", { templates: list });
      haptic("success");
    } catch (caught) {
      haptic("error");
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setFitting(false);
    }
  }

  return {
    template,
    settings,
    loading,
    error,
    busy,
    fitting,
    mealTypes,
    visibleItems,
    fact,
    targets,
    load,
    deleteItem,
    reorderItems,
    saveItemGrams,
    fitGrams,
  };
}

function readTemplate(data: unknown): MealTemplateDetail | null {
  return readMealTemplatePayload(data);
}

function readSettings(data: unknown): UserSettings | null {
  return readSettingsPayload(data);
}
