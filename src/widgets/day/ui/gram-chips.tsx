"use client";

import { QUICK_GRAMS } from "@/entities/nutrition";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";

export function GramChips({
  onPick,
  defaultPortionG,
  defaultPortionLabel,
}: {
  onPick: (grams: number) => void;
  defaultPortionG?: number | null;
  defaultPortionLabel?: string | null;
}) {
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
      <div className="grid grid-cols-4 gap-2">
        {QUICK_GRAMS.map((value) => (
          <Button
            key={value}
            type="button"
            variant="outline"
            className="h-12 text-base"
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
