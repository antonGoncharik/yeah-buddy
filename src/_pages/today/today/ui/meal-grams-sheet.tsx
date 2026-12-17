"use client";

import type { MealItem, MealType } from "@/entities/nutrition";
import { PortionGramsSheet, saveMealItemGrams } from "@/widgets/day";
import { MealMoveButtons } from "./meal-move-buttons";
import { moveOpenMealItem } from "./move-open-meal-item";

export function MealGramsSheet({
  item,
  date,
  itemHref,
  meals = [],
  onClose,
}: {
  item: MealItem;
  date: string;
  itemHref: string;
  meals?: ReadonlyArray<{ id: string; meal_type: MealType }>;
  onClose: () => void;
}) {
  return (
    <PortionGramsSheet
      title={item.name_snapshot}
      portionHref={itemHref}
      portionLabel="Порция и ужарка"
      initialGrams={item.grams}
      per100={item.per_100_snapshot}
      foodId={item.food_id}
      defaultPortionG={item.default_portion_g ?? null}
      defaultPortionLabel={item.default_portion_label ?? null}
      onPersist={(grams) => saveMealItemGrams({ date, item, grams })}
      onClose={onClose}
      after={({ saving, setSaving, setError }) => (
        <div data-keyboard-hide>
          <MealMoveButtons
            meals={meals}
            currentMealId={item.meal_id}
            itemId={item.id}
            disabled={saving}
            onMove={(mealId) => {
              void moveOpenMealItem({
                date,
                item,
                mealId,
                setSaving,
                setError,
                onClose,
              });
            }}
          />
        </div>
      )}
    />
  );
}
