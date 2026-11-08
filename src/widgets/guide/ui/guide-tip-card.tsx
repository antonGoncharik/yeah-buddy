"use client";

import type { GuideTip } from "@/entities/guide";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { DumbbellDoodle, MealDayDoodle } from "@/shared/ui/doodles";
import { WiggleTap } from "@/shared/ui/wiggle-tap";

export function GuideTipCard({
  tip,
  onDismiss,
}: {
  tip: GuideTip;
  onDismiss: () => void;
}) {
  return (
    <section className="card-surface animate-rise flex flex-col gap-3 px-5 py-4">
      <div>
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          {tip.id === "workouts" ? (
            <WiggleTap>
              <DumbbellDoodle className="h-3.5 w-7 text-primary/80" />
            </WiggleTap>
          ) : (
            <WiggleTap>
              <MealDayDoodle className="size-4 text-primary/80" />
            </WiggleTap>
          )}
          Подсказка
        </div>
        <h2 className="mt-1 text-xl font-semibold tracking-tight">
          {tip.title}
        </h2>
      </div>
      <p className="text-base leading-relaxed text-muted-foreground">
        {tip.body}
      </p>
      <Button
        type="button"
        variant="ghost"
        className="h-11 w-full text-base"
        onClick={() => {
          haptic("tick");
          onDismiss();
        }}
      >
        Понятно
      </Button>
    </section>
  );
}
