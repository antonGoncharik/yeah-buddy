"use client";

import { useEffect, useRef } from "react";
import { previewMealItemGrams, readCachedDay } from "@/entities/day";
import { gramsAfterPieceStep } from "@/entities/food";
import type { MealItem } from "@/entities/nutrition";
import { haptic } from "@/shared/lib/telegram";
import { saveMealItemGrams } from "@/widgets/day";

const PIECE_SAVE_MS = 180;

export function usePieceStep(
  date: string,
  deleteItem: (item: MealItem) => Promise<void>,
): (row: MealItem, direction: -1 | 1) => void {
  const dateRef = useRef(date);
  const deleteRef = useRef(deleteItem);
  dateRef.current = date;
  deleteRef.current = deleteItem;
  const goals = useRef(new Map<string, number>());
  const bases = useRef(new Map<string, number>());
  const rows = useRef(new Map<string, MealItem>());
  const timers = useRef(new Map<string, number>());
  const tails = useRef(new Map<string, Promise<void>>());

  useEffect(() => {
    const pendingTimers = timers.current;
    const pendingGoals = goals.current;
    const pendingRows = rows.current;
    return () => {
      for (const timer of pendingTimers.values()) {
        window.clearTimeout(timer);
      }
      pendingTimers.clear();
      for (const [id, goal] of pendingGoals) {
        const row = pendingRows.get(id);
        if (row && goal > 0) {
          void saveMealItemGrams({
            date: dateRef.current,
            item: row,
            grams: goal,
          });
        }
      }
    };
  }, []);

  function enqueue(row: MealItem) {
    const goal = goals.current.get(row.id);
    if (goal == null) {
      return;
    }
    goals.current.delete(row.id);
    const previous = tails.current.get(row.id) ?? Promise.resolve();
    const run = previous.then(
      () => apply(row, goal),
      () => apply(row, goal),
    );
    tails.current.set(
      row.id,
      run.then(
        () => undefined,
        () => undefined,
      ),
    );
  }

  async function apply(row: MealItem, goal: number) {
    if (goal <= 0) {
      await deleteRef.current(row);
      const day = readCachedDay(dateRef.current);
      const still = day?.meals.some((meal) =>
        meal.items.some((item) => item.id === row.id),
      );
      if (!still) {
        bases.current.delete(row.id);
        goals.current.delete(row.id);
        return;
      }
      if (!goals.current.has(row.id)) {
        const revert = bases.current.get(row.id);
        if (revert != null) {
          previewMealItemGrams(dateRef.current, row.id, revert);
        }
        bases.current.delete(row.id);
      }
      return;
    }

    await saveMealItemGrams({
      date: dateRef.current,
      item: row,
      grams: goal,
    });
    if (goals.current.has(row.id)) {
      bases.current.set(row.id, goal);
      return;
    }
    bases.current.delete(row.id);
  }

  return (row, direction) => {
    if (row.food_id == null) {
      return;
    }
    const current = goals.current.has(row.id)
      ? goals.current.get(row.id)
      : row.grams;
    if (current == null) {
      return;
    }
    const next = gramsAfterPieceStep(
      current,
      row.default_portion_g,
      row.default_portion_label,
      direction,
    );
    if (next == null) {
      return;
    }
    if (!bases.current.has(row.id)) {
      bases.current.set(row.id, current);
    }
    haptic("tick");
    goals.current.set(row.id, next);
    rows.current.set(row.id, row);
    const pending = timers.current.get(row.id);
    if (pending != null) {
      window.clearTimeout(pending);
    }
    if (next <= 0) {
      timers.current.delete(row.id);
      enqueue(row);
      return;
    }
    previewMealItemGrams(dateRef.current, row.id, next);
    timers.current.set(
      row.id,
      window.setTimeout(() => {
        timers.current.delete(row.id);
        enqueue(row);
      }, PIECE_SAVE_MS),
    );
  };
}
