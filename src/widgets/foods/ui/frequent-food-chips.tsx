"use client";

import { useDiaryDensity } from "@/entities/day";
import { quickAddPortionLabel } from "@/entities/food";
import type { Food } from "@/entities/nutrition";
import { cn } from "@/shared/lib/core";

export function FrequentFoodChips({
  foods,
  busy,
  addingId,
  onPick,
  className,
}: {
  foods: Food[];
  busy?: boolean;
  addingId?: string | null;
  onPick: (food: Food) => void;
  className?: string;
}) {
  const { density } = useDiaryDensity();
  const compact = density === "compact";

  if (foods.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex gap-2 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      {foods.map((food) => {
        const portion = quickAddPortionLabel(food);
        const pending = addingId === food.id;

        return (
          <button
            key={food.id}
            type="button"
            disabled={
              busy || pending || (addingId != null && addingId !== food.id)
            }
            onClick={() => onPick(food)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-xl border border-border/60 bg-card px-3 font-medium text-foreground shadow-[0_1px_2px_oklch(0.24_0.03_50/4%)] transition-[transform,background-color,border-color] duration-200 ease-[var(--ease-out-soft)]",
              "hover:border-border hover:bg-muted/50 active:scale-[0.97] disabled:opacity-50 motion-reduce:transition-none",
              compact
                ? "min-h-9 py-1.5 text-sm"
                : "min-h-11 py-2 text-[0.9375rem]",
              pending && "opacity-70",
            )}
          >
            {pending ? (
              "…"
            ) : (
              <>
                <span>{food.name}</span>
                {portion ? (
                  <span className="font-num rounded-md bg-muted/80 px-1.5 py-0.5 text-xs font-medium text-muted-foreground">
                    {portion}
                  </span>
                ) : null}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
