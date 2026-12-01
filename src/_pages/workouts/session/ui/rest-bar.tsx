"use client";

import { REST_DONE_LABEL } from "@/entities/nutrition";
import { formatRestClock } from "@/entities/workout";
import { Button } from "@/shared/ui/button";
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
  if (left === 0) {
    return (
      <div className="card-surface flex animate-recap-glow flex-col gap-2.5 border-primary/25 px-4 py-3">
        <p className="text-lg font-semibold tracking-tight">
          {away ? "Отдых закончился" : REST_DONE_LABEL}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" className="h-11 text-base" onClick={onRestart}>
            Ещё раз
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="h-11 text-base"
            onClick={onStop}
          >
            Скрыть
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="card-surface flex w-full flex-col gap-2.5 px-4 py-3">
      <div className="flex items-center gap-2">
        <p className="font-num min-w-0 flex-1 text-3xl font-bold">
          {formatRestClock(left)}
        </p>
        <Button
          type="button"
          variant="ghost"
          className="h-10 shrink-0 px-3 text-sm font-medium"
          onClick={onStop}
        >
          Стоп
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-11 text-base"
          onClick={onSubtract}
        >
          −30 с
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11 text-base"
          onClick={onAdd}
        >
          +30 с
        </Button>
      </div>
      {nextLine ? (
        <p className="text-sm leading-snug text-muted-foreground">{nextLine}</p>
      ) : null}
      <RestLoadGame key={round} targetKg={targetKg} />
    </div>
  );
}
