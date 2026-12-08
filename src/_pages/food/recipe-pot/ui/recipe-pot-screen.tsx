"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  calendarToday,
  isIsoDate,
  todayHomeHref,
  withDateQuery,
} from "@/entities/day";
import {
  type RecipeLine,
  readFoodPayload,
  recipeCookedGrams,
  recipePer100,
  recipePortion,
  recipeRawGrams,
} from "@/entities/food";
import type { Food } from "@/entities/nutrition";
import {
  formatKcal,
  formatMacro,
  isDayType,
  isMealType,
} from "@/entities/nutrition";
import { postJson } from "@/shared/api";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { addMealItemGrams } from "@/widgets/day";
import { FoodFormShell } from "@/widgets/foods";
import {
  RecipePotLine,
  RecipePotName,
  RecipePotSearch,
} from "./recipe-pot-fields";

const SHRINK = [10, 20, 30] as const;
const PORTIONS = [1, 2, 3, 4] as const;

interface PotLine {
  food: Food;
  grams: string;
}

export function RecipePotScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mealId = readParam(searchParams.get("mealId"));
  const dayTypeRaw = readParam(searchParams.get("dayType"));
  const mealTypeRaw = readParam(searchParams.get("mealType"));
  const dateRaw = readParam(searchParams.get("date"));
  const dayType = isDayType(dayTypeRaw) ? dayTypeRaw : undefined;
  const mealType = isMealType(mealTypeRaw) ? mealTypeRaw : undefined;
  const date = dateRaw && isIsoDate(dateRaw) ? dateRaw : null;
  const nameRef = useRef("");
  const [lines, setLines] = useState<PotLine[]>([]);
  const [cooked, setCooked] = useState("");
  const [shrink, setShrink] = useState<number | null>(null);
  const [portions, setPortions] = useState<(typeof PORTIONS)[number]>(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recipeLines: RecipeLine[] = lines.flatMap((line) => {
    const grams = Number(line.grams.replace(",", "."));
    if (!(grams > 0)) {
      return [];
    }
    return [
      {
        grams,
        proteinPer100: line.food.protein_per_100,
        fatPer100: line.food.fat_per_100,
        carbsPer100: line.food.carbs_per_100,
      },
    ];
  });
  const raw = recipeRawGrams(recipeLines);
  const cookedGrams = useMemo(() => {
    const typed = Number(cooked.replace(",", "."));
    return recipeCookedGrams({
      rawGrams: raw,
      cookedGrams: cooked.trim() === "" ? null : typed,
      shrinkPercent: shrink,
    });
  }, [cooked, raw, shrink]);
  const per100 =
    cookedGrams != null ? recipePer100(recipeLines, cookedGrams) : null;
  const portion =
    cookedGrams != null ? recipePortion(cookedGrams, portions) : null;

  function addFood(food: Food) {
    haptic("tick");
    setLines((current) => {
      const existing = current.find((line) => line.food.id === food.id);
      if (existing) {
        return current;
      }
      return [...current, { food, grams: "100" }];
    });
  }

  const setLineGrams = useCallback((foodId: string, grams: string) => {
    setLines((current) =>
      current.map((item) =>
        item.food.id === foodId ? { ...item, grams } : item,
      ),
    );
  }, []);

  const removeLine = useCallback((foodId: string) => {
    setLines((current) => current.filter((item) => item.food.id !== foodId));
  }, []);

  const backHref = mealId
    ? withDateQuery(`/today/meals/${mealId}/add`, date, calendarToday())
    : dayType && mealType
      ? `/settings/meals/${dayType}/${mealType}/add`
      : "/foods";

  async function save(logPortion: boolean) {
    const title = nameRef.current.trim();
    if (title === "" || !per100 || saving) {
      haptic("warn");
      setError("Нужны название, ингредиенты и правдоподобный вес готового.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const data = await postJson("/api/foods", {
        name: title,
        state: "cooked",
        protein_per_100: per100.protein,
        fat_per_100: per100.fat,
        carbs_per_100: per100.carbs,
        default_portion_g: portion?.grams ?? 250,
        default_portion_label: portion?.label ?? null,
      });
      const food = readFoodPayload(data);
      haptic("commit");
      if (logPortion && mealId && food && portion) {
        try {
          await addMealItemGrams({
            date: date ?? calendarToday(),
            mealId,
            food,
            grams: portion.grams,
          });
          router.replace(todayHomeHref(date, calendarToday()));
          return;
        } catch (caught) {
          haptic("error");
          setSaving(false);
          setError(
            caught instanceof Error
              ? caught.message
              : "Блюдо сохранилось, порция не записалась.",
          );
          router.push(
            withDateQuery(
              `/today/meals/${mealId}/add/${food.id}`,
              date,
              calendarToday(),
            ),
          );
          return;
        }
      }
      const next = food
        ? mealId
          ? withDateQuery(
              `/today/meals/${mealId}/add/${food.id}`,
              date,
              calendarToday(),
            )
          : dayType && mealType
            ? `/settings/meals/${dayType}/${mealType}/add/${food.id}`
            : `/food/${food.id}`
        : "/foods";
      router.push(next);
    } catch (caught) {
      haptic("error");
      setSaving(false);
      setError(caught instanceof Error ? caught.message : "Не сохранилось.");
    }
  }

  return (
    <FoodFormShell title="Своя кастрюля" backHref={backHref}>
      <div className="flex flex-col gap-4">
        <p className="text-base leading-relaxed text-muted-foreground">
          Сложи сырые продукты и вес готового блюда. Кастрюля станет одним
          продуктом с КБЖУ на 100 г.
        </p>
        <RecipePotName nameRef={nameRef} />
        <RecipePotSearch onAdd={addFood} />
        {lines.length > 0 ? (
          <div className="card-surface divide-y divide-border/35 px-4 py-1">
            {lines.map((line) => (
              <RecipePotLine
                key={line.food.id}
                foodId={line.food.id}
                name={line.food.name}
                grams={line.grams}
                onGrams={setLineGrams}
                onRemove={removeLine}
              />
            ))}
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {SHRINK.map((value) => (
            <Button
              key={value}
              type="button"
              variant={shrink === value ? "secondary" : "outline"}
              className="font-num min-h-10 text-sm"
              onClick={() => {
                haptic("tick");
                setShrink((current) => (current === value ? null : value));
                setCooked("");
              }}
            >
              −{value}%
            </Button>
          ))}
        </div>
        <Input
          inputMode="decimal"
          value={cooked}
          onChange={(event) => {
            setCooked(event.target.value);
            setShrink(null);
          }}
          placeholder="Вес готового, г"
          className="h-12 text-base"
        />
        <div className="grid grid-cols-4 gap-2">
          {PORTIONS.map((value) => (
            <Button
              key={value}
              type="button"
              variant={portions === value ? "secondary" : "outline"}
              className="min-h-10 text-sm"
              onClick={() => {
                haptic("tick");
                setPortions(value);
              }}
            >
              {value === 1 ? "1 порц." : `${value} порц.`}
            </Button>
          ))}
        </div>
        <div className="surface-inset flex flex-col gap-1 px-4 py-3">
          {per100 ? (
            <>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  На 100 г готового
                </span>
                <span className="font-num text-base font-bold">
                  {formatKcal(per100.kcal)}{" "}
                  <span className="font-sans text-xs font-medium text-muted-foreground">
                    ккал
                  </span>
                </span>
              </div>
              <p className="font-num text-xs text-muted-foreground">
                Б {formatMacro(per100.protein)} · Ж {formatMacro(per100.fat)} ·
                У {formatMacro(per100.carbs)}
                {portion ? ` · порция ${portion.grams} г` : ""}
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              {raw > 0 ? "Проверь вес готового." : "Добавь ингредиенты."}
            </p>
          )}
        </div>
        {error ? <p className="text-base text-destructive">{error}</p> : null}
        <Button
          type="button"
          className="h-14 text-lg"
          disabled={saving}
          onClick={() => void save(false)}
        >
          {saving ? "Сохраняю…" : "Сохранить блюдо"}
        </Button>
        {mealId && portion ? (
          <Button
            type="button"
            variant="outline"
            className="h-12 text-base"
            disabled={saving}
            onClick={() => void save(true)}
          >
            {`Сохранить и записать ${portion.grams} г`}
          </Button>
        ) : null}
      </div>
    </FoodFormShell>
  );
}

function readParam(value: string | null): string | undefined {
  if (!value || value.trim() === "") {
    return undefined;
  }
  return value;
}
