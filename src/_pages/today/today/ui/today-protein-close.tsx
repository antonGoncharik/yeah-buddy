"use client";

import { ChevronRight } from "lucide-react";
import { memo, useState } from "react";
import type { DayWithMeals } from "@/entities/day";
import { kcalRoom, macroRoomGrams } from "@/entities/nutrition";
import { haptic } from "@/shared/lib/telegram";
import { ProteinCloseSheet } from "./protein-close-sheet";

function TodayProteinClose({
  date,
  today,
  busy,
  remainingProtein,
  fact,
  shownDay,
  quickLogMeals,
  proteinLogMealId,
  onMealId,
}: {
  date: string;
  today: string;
  busy: boolean;
  remainingProtein: number;
  fact: { fat: number; carbs: number; kcal: number };
  shownDay: DayWithMeals;
  quickLogMeals: {
    id: string;
    meal_type: DayWithMeals["meals"][number]["meal_type"];
  }[];
  proteinLogMealId: string | null;
  onMealId: (mealId: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          haptic("tap");
          setOpen(true);
        }}
        className="card-surface flex min-h-11 w-full items-center justify-between gap-2 px-3.5 py-2 text-left transition-[transform,background-color] duration-150 hover:bg-primary/5 active:scale-[0.985] disabled:opacity-60"
      >
        <span className="flex min-w-0 items-center gap-2 text-sm">
          <span
            aria-hidden
            className="size-2 shrink-0 rounded-full bg-[var(--macro-protein)]"
          />
          <span className="min-w-0">
            <span className="block font-semibold text-foreground">
              Добить белок
            </span>
            <span className="font-num block text-xs text-muted-foreground">
              ещё {Math.round(remainingProtein)} г · из твоих продуктов
            </span>
          </span>
        </span>
        <ChevronRight
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden
        />
      </button>
      {open ? (
        <ProteinCloseSheet
          date={date}
          today={today}
          meals={quickLogMeals}
          mealId={proteinLogMealId}
          onMealId={onMealId}
          remainingProtein={remainingProtein}
          remainingFat={macroRoomGrams(fact.fat, shownDay.target_fat, "fat")}
          remainingCarbs={macroRoomGrams(
            fact.carbs,
            shownDay.target_carbs,
            "carbs",
          )}
          remainingKcal={shownDay.target_kcal - fact.kcal}
          kcalBudget={kcalRoom(fact.kcal, shownDay.target_kcal)}
          busy={busy}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

export const MemoTodayProteinClose = memo(TodayProteinClose);
