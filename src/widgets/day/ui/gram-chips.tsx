"use client";

import {
  buildQuickGramButtons,
  layoutPortionGramSlots,
  type PortionGramSlot,
} from "@/entities/food";
import { formatGrams } from "@/entities/nutrition";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { usePortionCueData } from "./use-portion-cues";

function sameGrams(left: number, right: number | null | undefined): boolean {
  if (right == null || !Number.isFinite(right)) {
    return false;
  }
  return Math.round(left * 10) === Math.round(right * 10);
}

export function GramChips({
  onPick,
  foodId,
  currentGrams,
  compact = false,
  prepared,
}: {
  onPick: (grams: number) => void;
  foodId?: string | null;
  currentGrams?: number | null;
  compact?: boolean;
  prepared?: {
    slots: PortionGramSlot[];
  };
}) {
  if (prepared) {
    return (
      <GramChipGrid
        compact={compact}
        currentGrams={currentGrams}
        slots={prepared.slots}
        onPick={onPick}
      />
    );
  }
  return (
    <LoadingGramChips
      foodId={foodId}
      currentGrams={currentGrams}
      compact={compact}
      onPick={onPick}
    />
  );
}

function LoadingGramChips({
  onPick,
  foodId,
  currentGrams,
  compact,
}: {
  onPick: (grams: number) => void;
  foodId?: string | null;
  currentGrams?: number | null;
  compact: boolean;
}) {
  const cues = usePortionCueData(foodId);
  if (!cues.ready) {
    return null;
  }
  const layout = layoutPortionGramSlots({
    options: buildQuickGramButtons({
      foodGrams: cues.foodGrams,
      userGrams: cues.userGrams,
    }),
    history: cues.history,
    defaultPortionG: null,
  });
  return (
    <GramChipGrid
      compact={compact}
      currentGrams={currentGrams}
      slots={layout.slots}
      onPick={onPick}
    />
  );
}

function GramChipGrid({
  compact,
  currentGrams,
  slots,
  onPick,
}: {
  compact: boolean;
  currentGrams?: number | null;
  slots: PortionGramSlot[];
  onPick: (grams: number) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {slots.map((slot) => (
        <GramButton
          key={slot.grams}
          compact={compact}
          grams={slot.grams}
          frequent={slot.frequent}
          active={sameGrams(slot.grams, currentGrams)}
          onPick={onPick}
        />
      ))}
    </div>
  );
}

function GramButton({
  grams,
  frequent,
  active,
  compact = false,
  onPick,
}: {
  grams: number;
  frequent: boolean;
  active: boolean;
  compact?: boolean;
  onPick: (grams: number) => void;
}) {
  if (compact) {
    return (
      <button
        type="button"
        className={cn(
          "font-num relative flex h-9 items-center justify-center rounded-xl border text-xs font-semibold transition-colors active:scale-95",
          active
            ? "border-primary/45 bg-primary/14 text-primary"
            : frequent
              ? "border-primary/25 bg-primary/[0.06] text-foreground hover:bg-primary/10"
              : "border-border/70 bg-card text-foreground hover:bg-muted",
        )}
        onClick={() => {
          haptic("tick");
          onPick(grams);
        }}
      >
        {formatGrams(grams)}
      </button>
    );
  }

  return (
    <Button
      type="button"
      variant="outline"
      className={cn(
        "font-num h-11 rounded-xl text-sm font-semibold",
        active &&
          "border-primary/45 bg-primary/14 text-primary hover:bg-primary/18",
        !active &&
          frequent &&
          "border-primary/25 bg-primary/[0.06] hover:bg-primary/10",
      )}
      onClick={() => {
        haptic("tick");
        onPick(grams);
      }}
    >
      {formatGrams(grams)}
    </Button>
  );
}
