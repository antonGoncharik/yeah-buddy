"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { LumpMacrosCreate } from "@/_pages/today/lump-macros/@x/today/add-food";
import {
  calendarToday,
  daysUrl,
  isIsoDate,
  isWritableDayDate,
  peekFood,
  readCalendarToday,
  readDayWritable,
  todayHomeHref,
  withDateQuery,
} from "@/entities/day";
import { parseFoodYield, readFoodPayload } from "@/entities/food";
import type { Food } from "@/entities/nutrition";
import { peekJson } from "@/shared/api";
import { LOAD_FAILED, MEAL_UNDO_ACTION } from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import { ScreenError, ScreenLoading } from "@/shared/ui/screen-status";
import { useUndoToast } from "@/shared/ui/undo-toast-provider";
import {
  addMealItemGrams,
  GramsScreen,
  mealAddedLine,
  removeMealItem,
} from "@/widgets/day";

export function AddFoodScreen() {
  const params = useParams<{ mealId: string; foodId: string }>();
  if (params.foodId === "lump") {
    return <AddLumpMealItemPage mealId={params.mealId} />;
  }

  return <AddMealItemGramsPage mealId={params.mealId} foodId={params.foodId} />;
}

function AddLumpMealItemPage({ mealId }: { mealId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const date = readDateParam(searchParams.get("date"));
  const name = (searchParams.get("name") ?? "").trim();
  const today = calendarToday();
  const homeHref = todayHomeHref(date, today);
  const backHref = withDateQuery(`/today/meals/${mealId}/add`, date, today);
  const locked = Boolean(date && !isWritableDayDate(date, today));

  useEffect(() => {
    if (locked) {
      router.replace(homeHref);
    }
  }, [homeHref, locked, router]);

  if (locked) {
    return <ScreenLoading />;
  }

  return (
    <div className="flex flex-col gap-4">
      <AppHeader title="Записать" backHref={backHref} />
      <LumpMacrosCreate
        mealId={mealId}
        date={date ?? today}
        initialName={name}
        backHref={backHref}
        doneHref={homeHref}
      />
    </div>
  );
}

function AddMealItemGramsPage({
  mealId,
  foodId,
}: {
  mealId: string;
  foodId: string;
}) {
  const searchParams = useSearchParams();
  const undo = useUndoToast();
  const date = readDateParam(searchParams.get("date"));
  const [reloadToken, setReloadToken] = useState(0);
  const [food, setFood] = useState<Food | null>(null);
  const [today, setToday] = useState<string | null>(null);
  const [writable, setWritable] = useState(date == null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const backHref = withDateQuery(
    `/today/meals/${mealId}/add`,
    date,
    today ?? undefined,
  );
  const doneHref = todayHomeHref(date, today ?? undefined);
  const viewOnly = !writable;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      void reloadToken;
      setLoading(true);
      setError(null);

      const cachedFood = peekFood(foodId);
      if (cachedFood) {
        setFood(cachedFood);
        setLoading(false);
      }

      const cachedDay = date ? peekJson(daysUrl(date)) : null;
      if (date && cachedDay != null) {
        const loadedToday = readCalendarToday(cachedDay) ?? calendarToday();
        setToday(loadedToday);
        setWritable(readDayWritable(cachedDay, date, loadedToday));
      }

      try {
        const [foodResponse, dayResponse] = await Promise.all([
          fetch(`/api/foods/${foodId}`),
          date
            ? fetch(`/api/days?date=${encodeURIComponent(date)}`)
            : Promise.resolve(null),
        ]);
        if (cancelled) {
          return;
        }

        if (foodResponse.status === 404) {
          if (!cachedFood) {
            setError("Продукт не найден.");
            setFood(null);
          }
          return;
        }

        if (!foodResponse.ok) {
          throw new Error("load failed");
        }

        const data: unknown = await foodResponse.json();
        setFood(readFood(data) ?? cachedFood);

        if (date && dayResponse?.ok) {
          const dayData: unknown = await dayResponse.json();
          if (cancelled) {
            return;
          }
          const loadedToday = readCalendarToday(dayData);
          setToday(loadedToday);
          setWritable(
            loadedToday != null && readDayWritable(dayData, date, loadedToday),
          );
        } else if (date && cachedDay == null) {
          setWritable(false);
        } else if (!date) {
          setWritable(true);
        }
      } catch {
        if (!cancelled && !cachedFood) {
          setError(LOAD_FAILED);
          setFood(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [date, foodId, reloadToken]);

  return (
    <div className="flex flex-col gap-4">
      <AppHeader title="Порция" backHref={backHref} />
      {loading ? <ScreenLoading /> : null}
      {!loading && error ? (
        <ScreenError
          message={error}
          onRetry={() => setReloadToken((value) => value + 1)}
        />
      ) : null}
      {!loading && food ? (
        <GramsScreen
          name={food.name}
          protein={food.protein_per_100}
          fat={food.fat_per_100}
          carbs={food.carbs_per_100}
          kcal={food.kcal_per_100}
          initialGrams={food.default_portion_g ?? 100}
          defaultPortionG={food.default_portion_g}
          defaultPortionLabel={food.default_portion_label}
          yieldPair={parseFoodYield(food)}
          foodState={food.state}
          foodId={food.id}
          allowCooked
          backHref={backHref}
          doneHref={doneHref}
          readOnly={viewOnly}
          save={
            viewOnly
              ? undefined
              : async (grams) => {
                  const loggedOn = date ?? today ?? calendarToday();
                  const itemId = await addMealItemGrams({
                    date: loggedOn,
                    mealId,
                    food,
                    grams,
                  });
                  if (itemId) {
                    undo({
                      message: mealAddedLine([food.name], grams),
                      actionLabel: MEAL_UNDO_ACTION,
                      onUndo: () => removeMealItem({ date: loggedOn, itemId }),
                    });
                  }
                }
          }
        />
      ) : null}
    </div>
  );
}

function readFood(data: unknown): Food | null {
  return readFoodPayload(data);
}

function readDateParam(value: string | null): string | null {
  if (!value || !isIsoDate(value)) {
    return null;
  }

  return value;
}
