"use client";

import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import {
  CookieMark,
  Doodle,
  DUMBBELL_VIEWBOX,
  DumbbellMark,
} from "@/shared/ui/doodles";

export function OnboardingModeStep({
  gymEnabled,
  invalid = false,
  onPick,
}: {
  gymEnabled: boolean | null;
  invalid?: boolean;
  onPick: (gymEnabled: boolean) => void;
}) {
  const unselected = gymEnabled == null;

  return (
    <fieldset
      className="m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0"
      aria-label="Что ведём"
      aria-invalid={invalid || undefined}
    >
      <Button
        type="button"
        variant={gymEnabled === false ? "default" : "outline"}
        aria-pressed={gymEnabled === false}
        className={cn(
          "h-auto min-h-16 w-full flex-col items-stretch gap-1.5 rounded-[var(--radius-2xl)] px-4 py-4 text-left whitespace-normal",
          gymEnabled !== false && "card-surface hover:bg-muted/35",
          invalid && unselected && "border-destructive/50",
        )}
        onClick={() => {
          haptic("tick");
          onPick(false);
        }}
      >
        <span className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-xl",
              gymEnabled === false
                ? "bg-primary-foreground/16 text-primary-foreground"
                : "bg-primary/10 text-primary",
            )}
          >
            <Doodle className="size-5 shrink-0" viewBox="-12 -12 24 24">
              <CookieMark />
            </Doodle>
          </span>
          Только питание
        </span>
        <span
          className={
            gymEnabled === false
              ? "text-sm font-normal leading-snug text-primary-foreground/85"
              : "text-sm font-normal leading-snug text-muted-foreground"
          }
        >
          Дневник еды и цели. Зал можно включить позже в настройках.
        </span>
      </Button>
      <Button
        type="button"
        variant={gymEnabled === true ? "default" : "outline"}
        aria-pressed={gymEnabled === true}
        className={cn(
          "h-auto min-h-16 w-full flex-col items-stretch gap-1.5 rounded-[var(--radius-2xl)] px-4 py-4 text-left whitespace-normal",
          gymEnabled !== true && "card-surface hover:bg-muted/35",
          invalid && unselected && "border-destructive/50",
        )}
        onClick={() => {
          haptic("tick");
          onPick(true);
        }}
      >
        <span className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-xl",
              gymEnabled === true
                ? "bg-primary-foreground/16 text-primary-foreground"
                : "bg-primary/10 text-primary",
            )}
          >
            <Doodle className="size-5 shrink-0" viewBox={DUMBBELL_VIEWBOX}>
              <DumbbellMark />
            </Doodle>
          </span>
          Питание и тренировки
        </span>
        <span
          className={
            gymEnabled === true
              ? "text-sm font-normal leading-snug text-primary-foreground/85"
              : "text-sm font-normal leading-snug text-muted-foreground"
          }
        >
          Еда, программа в зале, веса и разборы.
        </span>
      </Button>
    </fieldset>
  );
}
