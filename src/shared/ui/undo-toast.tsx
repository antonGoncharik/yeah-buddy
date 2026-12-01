"use client";

import { cn } from "@/shared/lib/core";

export function UndoToast({
  message,
  actionLabel,
  onAction,
  className,
}: {
  message: string;
  actionLabel: string;
  onAction: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "animate-rise pointer-events-auto flex max-w-full items-center justify-between gap-3 rounded-full bg-foreground py-2 pr-2 pl-4 text-background shadow-[0_12px_30px_-6px_oklch(0.14_0.02_50/38%)] ring-1 ring-white/10",
        className,
      )}
      role="status"
    >
      <p className="min-w-0 truncate text-sm font-medium leading-snug">
        {message}
      </p>
      <button
        type="button"
        className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-full bg-background/16 px-3.5 text-xs font-semibold text-background transition-[background-color,transform] duration-150 hover:bg-background/25 active:scale-95"
        onClick={onAction}
      >
        {actionLabel}
      </button>
    </div>
  );
}
