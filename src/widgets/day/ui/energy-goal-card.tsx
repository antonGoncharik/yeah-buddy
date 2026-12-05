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

  const hasTrainingSplit =
    offer.trainingKcal != null && offer.trainingKcal !== offer.restKcal;
  const currentRestKcal = offer.currentRestKcal;
  const currentTrainingKcal = offer.currentTrainingKcal;
  const restMoved =
    currentRestKcal != null &&
    currentRestKcal > 0 &&
    Math.abs(offer.restKcal - currentRestKcal) >= 50;
  const trainingMoved =
    hasTrainingSplit &&
    offer.trainingKcal != null &&
    currentTrainingKcal != null &&
    currentTrainingKcal > 0 &&
    Math.abs(offer.trainingKcal - currentTrainingKcal) >= 50;

  const shiftLines: string[] = [];
  if (hasTrainingSplit && (restMoved || trainingMoved)) {
    if (currentRestKcal != null && currentRestKcal > 0) {
      shiftLines.push(
        `Отдых: ${formatKcal(currentRestKcal)} → ${formatKcal(offer.restKcal)} ккал`,
      );
    }
    if (
      offer.trainingKcal != null &&
      currentTrainingKcal != null &&
      currentTrainingKcal > 0
    ) {
      shiftLines.push(
        `Зал: ${formatKcal(currentTrainingKcal)} → ${formatKcal(offer.trainingKcal)} ккал`,
      );
    }
  } else if (!hasTrainingSplit && restMoved && currentRestKcal != null) {
    shiftLines.push(
      `Сейчас ${formatKcal(currentRestKcal)} → ${formatKcal(offer.restKcal)} ккал`,
    );
  }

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
        {shiftLines.length > 0 ? (
          <div className="surface-inset mt-2.5 flex flex-col gap-0.5 px-3 py-2 text-sm font-medium">
            {shiftLines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </div>
        ) : null}
        <p className="mt-2.5 text-sm leading-snug text-muted-foreground">
          {hasTrainingSplit
            ? "Расход посчитан по всей еде и весу за эти недели. «Поставить» обновит цели и для отдыха, и для зала."
            : "Расход посчитан по всей еде и весу за эти недели."}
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
