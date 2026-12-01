"use client";

import { Check } from "lucide-react";

import { cn } from "@/shared/lib/core";

export function SessionSetDoneButton({
  done,
  label,
  onClick,
}: {
  done: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={done}
      aria-label={label}
      className="flex size-11 shrink-0 items-center justify-center"
      onClick={onClick}
    >
      <span
        className={cn(
          "flex size-6 items-center justify-center rounded-full border-2 transition-[transform,background-color,border-color] duration-250 ease-[var(--ease-spring)] active:scale-85",
          done
            ? "scale-105 border-primary bg-primary text-primary-foreground shadow-2xs"
            : "border-border bg-card/80 hover:border-primary/50",
        )}
      >
        {done ? <Check className="size-3.5" strokeWidth={3} /> : null}
      </span>
    </button>
  );
}
