"use client";

import { useState } from "react";
import { reviewVisibleTemplate } from "@/entities/food";
import type { DayType, MealTemplateItemView } from "@/entities/nutrition";
import { DAY_TEMPLATE_TITLES } from "@/entities/nutrition";
import { AppHeader } from "@/shared/ui/app-header";
import { Button } from "@/shared/ui/button";
import { ScreenLoading } from "@/shared/ui/screen-status";
import { DaySummary, MealCard, PortionGramsSheet } from "@/widgets/day";
import { TemplateReview } from "@/widgets/food";
import { useMealTemplateScreen } from "./use-meal-template-screen";

export function MealTemplateScreen({ dayType }: { dayType: DayType }) {
  const {
    template,
    loading,
    error,
    busy,
    fitting,
    mealTypes,
    visibleItems,
    fact,
    targets,
    settings,
    load,
    deleteItem,
    reorderItems,
    saveItemGrams,
    fitGrams,
  } = useMealTemplateScreen(dayType);
  const [portionItem, setPortionItem] = useState<MealTemplateItemView | null>(
    null,
  );
  const review =
    template && settings ? reviewVisibleTemplate(template, settings) : null;

  return (
    <div className="flex flex-col gap-4">
      <AppHeader
        title={DAY_TEMPLATE_TITLES[dayType]}
        backHref="/settings/meals"
      />

      <div className="flex flex-col gap-5 px-4 pb-4">
        <p className="text-base text-muted-foreground">
          Новый день возьмёт этот состав. Уже записанные дни не изменятся.
        </p>

        {loading ? <ScreenLoading /> : null}

        {!loading && error && !template ? (
          <div className="animate-rise flex flex-col items-center gap-3">
            <p className="text-center text-lg font-medium">{error}</p>
            <Button
              className="h-12 min-w-40 text-base"
              onClick={() => void load()}
            >
              Повторить
            </Button>
          </div>
        ) : null}

        {!loading && template ? (
          <div className="flex flex-col gap-5">
            {error ? (
              <p className="animate-rise text-center text-lg font-medium">
                {error}
              </p>
            ) : null}

            <div className="animate-rise">
              <DaySummary day={targets} fact={fact} />
            </div>

            {review ? (
              <TemplateReview
                lines={review.lines}
                fitLabel={review.canFit ? "Подогнать граммы" : null}
                disabled={busy || fitting}
                pending={fitting}
                onFit={() => void fitGrams()}
              />
            ) : null}

            {mealTypes.map((mealType, index) => {
              const items = visibleItems
                .filter((item) => item.meal_type === mealType)
                .map((item) => ({
                  id: item.id,
                  name: item.food.name,
                  grams: item.grams,
                  protein: item.protein,
                  fat: item.fat,
                  carbs: item.carbs,
                  kcal: item.kcal,
                }));

              return (
                <MealCard
                  key={mealType}
                  mealType={mealType}
                  wrapItemNames
                  items={items}
                  itemHref={(item) =>
                    `/settings/template-items/${dayType}/${item.id}`
                  }
                  addHref={`/settings/meals/${dayType}/${mealType}/add`}
                  className="animate-rise"
                  style={{ animationDelay: `${80 + index * 50}ms` }}
                  onEditItemGrams={(line) => {
                    if (busy || fitting) {
                      return;
                    }
                    const row = visibleItems.find(
                      (item) => item.id === line.id,
                    );
                    if (row) {
                      setPortionItem(row);
                    }
                  }}
                  onDeleteItem={(line) => {
                    const row = visibleItems.find(
                      (item) => item.id === line.id,
                    );
                    if (row && !busy) {
                      void deleteItem(row);
                    }
                  }}
                  onReorderItems={(next) => {
                    if (!busy) {
                      void reorderItems(
                        mealType,
                        next.map((item) => item.id),
                      );
                    }
                  }}
                />
              );
            })}
            {portionItem ? (
              <PortionGramsSheet
                title={portionItem.food.name}
                portionHref={`/settings/template-items/${dayType}/${portionItem.id}`}
                portionLabel="Порция"
                initialGrams={portionItem.grams}
                per100={{
                  protein: portionItem.food.protein_per_100,
                  fat: portionItem.food.fat_per_100,
                  carbs: portionItem.food.carbs_per_100,
                  kcal: portionItem.food.kcal_per_100,
                }}
                foodId={portionItem.food_id}
                defaultPortionG={portionItem.food.default_portion_g}
                defaultPortionLabel={portionItem.food.default_portion_label}
                onPersist={(grams) => saveItemGrams(portionItem.id, grams)}
                onClose={() => setPortionItem(null)}
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
