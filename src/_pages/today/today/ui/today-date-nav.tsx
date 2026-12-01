"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export function TodayDateNav({
  canGoForward,
  onPrev,
  onNext,
}: {
  canGoForward: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex items-center gap-0.5 rounded-2xl border border-border/60 bg-card/75 p-0.5 shadow-2xs">
      <button
        type="button"
        className="flex size-10 items-center justify-center rounded-xl text-foreground transition-[background-color,transform] duration-200 ease-[var(--ease-out-soft)] hover:bg-muted/80 active:scale-95"
        aria-label="Предыдущий день"
        onClick={onPrev}
      >
        <ChevronLeft className="size-5" />
      </button>
      <button
        type="button"
        className="flex size-10 items-center justify-center rounded-xl text-foreground transition-[background-color,transform] duration-200 ease-[var(--ease-out-soft)] hover:bg-muted/80 active:scale-95 disabled:opacity-25"
        aria-label="Следующий день"
        disabled={!canGoForward}
        onClick={() => {
          if (!canGoForward) {
            return;
          }
          onNext();
        }}
      >
        <ChevronRight className="size-5" />
      </button>
    </div>
  );
}
