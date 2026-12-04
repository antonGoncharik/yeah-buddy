"use client";

import { Disc3, X } from "lucide-react";
import { useState } from "react";
import { REST_DONE_LABEL } from "@/entities/nutrition";
import { formatRestClock } from "@/entities/workout";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { SmoothCollapse } from "@/shared/ui/smooth-collapse";
import { RestLoadGame } from "./rest-load-game";

export function RestBar({
  left,
  targetKg,
  nextLine = null,
  round,
  onAdd,
  onSubtract,
  onStop,
  onRestart,
  away = false,
}: {
  left: number;
  targetKg: number;
  nextLine?: string | null;
  round: number;
  onAdd: () => void;
  onSubtract: () => void;
  onStop: () => void;
  onRestart: () => void;
  away?: boolean;
}) {
  const [gameOpen, setGameOpen] = useState(false);

  if (left === 0) {
    return (
      <div className="card-surface flex animate-recap-glow items-center justify-between gap-2.5 border-primary/25 px-3.5 py-2.5">
        <p className="min-w-0 flex-1 truncate text-base font-semibold tracking-tight">
          {away ? "Отдых закончился" : REST_DONE_LABEL}
        </p>
        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            className="h-9 px-3 text-sm"
            onClick={onRestart}
          >
            Ещё раз
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9"
            aria-label="Скрыть"
            onClick={onStop}
          >
            <X className="size-4" aria-hidden />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="card-surface flex w-full flex-col gap-1.5 px-3 py-2.5">
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="font-num h-9 shrink-0 px-2.5 text-xs font-semibold"
          onClick={onSubtract}
        >
          −30с
        </Button>
        <p className="font-num min-w-0 flex-1 text-center text-2xl font-bold leading-none">
          {formatRestClock(left)}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="font-num h-9 shrink-0 px-2.5 text-xs font-semibold"
          onClick={onAdd}
        >
          +30с
        </Button>
        {targetKg > 20 ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Собрать блины на штангу"
            aria-expanded={gameOpen}
            className={cn(
              "size-9 shrink-0",
              gameOpen && "bg-primary/12 text-primary",
            )}
            onClick={() => {
              haptic("tick");
              setGameOpen((open) => !open);
            }}
          >
            <Disc3 className="size-4" aria-hidden />
          </Button>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-9 shrink-0"
          aria-label="Стоп"
          onClick={onStop}
        >
          <X className="size-4" aria-hidden />
        </Button>
      </div>
      {nextLine ? (
        <p className="truncate px-0.5 text-xs leading-snug text-muted-foreground">
          {nextLine}
        </p>
      ) : null}
      {targetKg > 20 ? (
        <SmoothCollapse open={gameOpen}>
          <div className="pt-1">
            <RestLoadGame key={round} targetKg={targetKg} />
          </div>
        </SmoothCollapse>
      ) : null}
    </div>
  );
}
