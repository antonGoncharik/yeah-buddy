"use client";

import { useEffect, useRef } from "react";
import { useDiaryDensity } from "@/entities/day";
import { trackClientEvent } from "@/entities/growth/analytics";
import {
  type EnergyGoalOffer,
  energyGoalLine,
  formatKcal,
} from "@/entities/nutrition";
import { cn } from "@/shared/lib/core";
import { Button } from "@/shared/ui/button";

export function EnergyGoalHintCard({ line }: { line: string }) {
  const { density } = useDiaryDensity();
  const compact = density === "compact";

  return (
    <section
      className={cn(
        "card-surface border border-border/80 bg-muted/30",
        compact ? "px-4 py-3" : "px-5 py-4",
      )}
    >
      <p
        className={cn(
          "leading-snug text-muted-foreground",
          compact ? "text-sm" : "text-base",
        )}
      >
        {line}
      </p>
    </section>
  );
}

export function EnergyGoalCard({
  offer,
  busy,
  onApply,
  onDismiss,
}: {
  offer: EnergyGoalOffer;
  busy: boolean;
  onApply: () => void;
  onDismiss: () => void;
}) {
  const shown = useRef(false);
  const { density } = useDiaryDensity();
  const compact = density === "compact";

  useEffect(() => {
    if (shown.current) {
      return;
    }
    shown.current = true;
    void trackClientEvent("energy_offer_shown", {
      rest_kcal: offer.restKcal,
    });
  }, [offer.restKcal]);

  const currentRestKcal = offer.currentRestKcal;
  const shift =
    currentRestKcal != null &&
    currentRestKcal > 0 &&
    Math.abs(offer.restKcal - currentRestKcal) >= 50
      ? `Сейчас ${formatKcal(currentRestKcal)} → ${formatKcal(offer.restKcal)} на отдыхе.`
      : null;

  return (
    <section
      className={cn(
        "card-surface flex flex-col border-primary/25",
        compact ? "gap-2.5 px-4 py-3.5" : "gap-3.5 px-4 py-4",
      )}
    >
      <div>
        <span className="inline-flex items-center rounded-full bg-primary/12 px-2.5 py-0.5 text-xs font-semibold text-primary">
          Цель по дневнику
        </span>
        <p
          className={cn(
            "mt-2 font-medium leading-snug",
            compact ? "text-sm" : "text-base",
          )}
        >
          {energyGoalLine(offer)}
        </p>
        {shift ? (
          <div className="surface-inset mt-2.5 px-3 py-2 text-sm font-medium">
            {shift}
          </div>
        ) : null}
        <p className="mt-2.5 text-sm leading-snug text-muted-foreground">
          Цифра — цель дня отдыха, не вчерашней тренировки. Расход считается по
          всей еде и весу за эти недели. «Поставить» обновит и отдых, и зал: в
          зале углеводов больше.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button
          className="h-12 w-full text-base"
          disabled={busy}
          onClick={onApply}
        >
          Поставить цель
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-12 w-full text-base"
          disabled={busy}
          onClick={onDismiss}
        >
          Оставить как есть
        </Button>
      </div>
    </section>
  );
}
