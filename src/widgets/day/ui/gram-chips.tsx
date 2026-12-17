"use client";

import {
  buildQuickGramButtons,
  layoutPortionGramSlots,
  type PortionGramSlot,
  type PortionLayoutChip,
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
  defaultPortionG,
  defaultPortionLabel,
  compact = false,
  prepared,
}: {
  onPick: (grams: number) => void;
  foodId?: string | null;
  currentGrams?: number | null;
  defaultPortionG?: number | null;
  defaultPortionLabel?: string | null;
  compact?: boolean;
  prepared?: {
    slots: PortionGramSlot[];
    usual: PortionLayoutChip | null;
  };
}) {
  if (prepared) {
    return (
      <GramChipGrid
        compact={compact}
        currentGrams={currentGrams}
        defaultPortionG={defaultPortionG}
        defaultPortionLabel={defaultPortionLabel}
        slots={prepared.slots}
        usual={prepared.usual}
        onPick={onPick}
      />
    );
  }
  return (
    <LoadingGramChips
      foodId={foodId}
      currentGrams={currentGrams}
      defaultPortionG={defaultPortionG}
      defaultPortionLabel={defaultPortionLabel}
      compact={compact}
      onPick={onPick}
    />
  );
}

function LoadingGramChips({
  onPick,
  foodId,
  currentGrams,
  defaultPortionG,
  defaultPortionLabel,
  compact,
}: {
  onPick: (grams: number) => void;
  foodId?: string | null;
  currentGrams?: number | null;
  defaultPortionG?: number | null;
  defaultPortionLabel?: string | null;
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
    defaultPortionG,
  });
  return (
    <GramChipGrid
      compact={compact}
      currentGrams={currentGrams}
      defaultPortionG={defaultPortionG}
      defaultPortionLabel={defaultPortionLabel}
      slots={layout.slots}
      usual={layout.usual}
      onPick={onPick}
    />
  );
}

function GramChipGrid({
  compact,
  currentGrams,
  defaultPortionG,
  defaultPortionLabel,
  slots,
  usual,
  onPick,
}: {
  compact: boolean;
  currentGrams?: number | null;
  defaultPortionG?: number | null;
  defaultPortionLabel?: string | null;
  slots: PortionGramSlot[];
  usual: PortionLayoutChip | null;
  onPick: (grams: number) => void;
}) {
  const mid = Math.floor(slots.length / 2);
  const leading = slots.slice(0, mid);
  const trailing = slots.slice(mid);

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
        <div className="grid grid-cols-4 gap-1.5">
          {leading.map((slot) => (
            <GramButton
              key={slot.grams}
              compact
              grams={slot.grams}
              frequent={slot.frequent}
              active={sameGrams(slot.grams, currentGrams)}
              onPick={onPick}
            />
          ))}
          {usual ? (
            <button
              type="button"
              className="col-span-4 h-8 truncate rounded-xl bg-secondary px-2.5 text-xs font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80 active:scale-95"
              onClick={() => {
                haptic("tick");
                onPick(usual.grams);
              }}
            >
              {usual.label}
            </button>
          ) : null}
          {trailing.map((slot) => (
            <GramButton
              key={slot.grams}
              compact
              grams={slot.grams}
              frequent={slot.frequent}
              active={sameGrams(slot.grams, currentGrams)}
              onPick={onPick}
            />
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
        {leading.map((slot) => (
          <GramButton
            key={slot.grams}
            grams={slot.grams}
            frequent={slot.frequent}
            active={sameGrams(slot.grams, currentGrams)}
            onPick={onPick}
          />
        ))}
        {usual ? (
          <Button
            type="button"
            variant="secondary"
            className="col-span-4 h-11 text-sm"
            onClick={() => {
              haptic("tick");
              onPick(usual.grams);
            }}
          >
            {usual.label}
          </Button>
        ) : null}
        {trailing.map((slot) => (
          <GramButton
            key={slot.grams}
            grams={slot.grams}
            frequent={slot.frequent}
            active={sameGrams(slot.grams, currentGrams)}
            onPick={onPick}
          />
        ))}
      </div>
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
