"use client";

import type { PortionLayoutChip } from "@/entities/food";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";

export function PortionHistoryChips({
  chips,
  compact = false,
  onPick,
}: {
  chips: readonly PortionLayoutChip[];
  compact?: boolean;
  onPick: (grams: number) => void;
}) {
  if (chips.length === 0) {
    return null;
  }

  if (compact) {
    return (
      <div
        className={cn(
          "grid gap-1.5",
          chips.length === 1
            ? "grid-cols-1"
            : chips.length === 2
              ? "grid-cols-2"
              : "grid-cols-3",
        )}
      >
        {chips.map((chip) => (
          <button
            key={chip.label}
            type="button"
            className="h-8 min-w-0 truncate rounded-xl bg-secondary px-2.5 text-xs font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80 active:scale-95"
            onClick={() => {
              haptic("tick");
              onPick(chip.grams);
            }}
          >
            {chip.label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {chips.map((chip) => (
        <Button
          key={chip.label}
          type="button"
          variant="secondary"
          className="h-12 text-base"
          onClick={() => {
            haptic("tick");
            onPick(chip.grams);
          }}
        >
          {chip.label}
        </Button>
      ))}
    </div>
  );
}
