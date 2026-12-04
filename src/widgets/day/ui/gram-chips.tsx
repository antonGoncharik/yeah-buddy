"use client";

import { QUICK_GRAMS } from "@/entities/nutrition";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";

export function GramChips({
  onPick,
  defaultPortionG,
  defaultPortionLabel,
  compact = false,
}: {
  onPick: (grams: number) => void;
  defaultPortionG?: number | null;
  defaultPortionLabel?: string | null;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <div className="flex flex-col gap-1.5">
        {defaultPortionG ? (
          <button
            type="button"
            className="h-8 truncate rounded-xl bg-secondary px-2.5 text-xs font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80 active:scale-95"
            onClick={() => {
              haptic("tick");
              onPick(defaultPortionG);
            }}
          >
            {defaultPortionLabel
              ? `Стандартная порция · ${defaultPortionLabel}`
              : "Стандартная порция"}
          </button>
        ) : null}
        <div className="grid grid-cols-8 gap-1">
          {QUICK_GRAMS.map((value) => (
            <button
              key={value}
              type="button"
              className="font-num flex h-8 items-center justify-center rounded-lg border border-border/70 bg-card text-xs font-semibold text-foreground transition-colors hover:bg-muted active:scale-95"
              onClick={() => {
                haptic("tick");
                onPick(value);
              }}
            >
              {value}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {defaultPortionG ? (
        <Button
          type="button"
          variant="secondary"
          className="h-14 text-base"
          onClick={() => {
            haptic("tick");
            onPick(defaultPortionG);
          }}
        >
          {defaultPortionLabel
            ? `Стандартная порция · ${defaultPortionLabel}`
            : "Стандартная порция"}
        </Button>
      ) : null}
      <div className="grid grid-cols-4 gap-1.5">
        {QUICK_GRAMS.map((value) => (
          <Button
            key={value}
            type="button"
            variant="outline"
            className="font-num h-11 rounded-xl text-sm font-semibold"
            onClick={() => {
              haptic("tick");
              onPick(value);
            }}
          >
            {value}
          </Button>
        ))}
      </div>
    </div>
  );
}
