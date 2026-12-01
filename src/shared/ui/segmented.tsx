"use client";

import type { ReactNode } from "react";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  disabled,
}: {
  value: T;
  options: Array<{ id: T; label: string; icon?: ReactNode }>;
  onChange: (id: T) => void;
  disabled?: boolean;
}) {
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.id === value),
  );
  const count = options.length;

  return (
    <div
      className="relative grid auto-cols-fr grid-flow-col gap-1 overflow-hidden rounded-[1.125rem] bg-muted/70 p-1 ring-1 ring-inset ring-foreground/[0.04]"
      style={{
        gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
      }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-[0.875rem] bg-card shadow-[0_1px_3px_oklch(0.22_0.03_50/8%),inset_0_1px_0_oklch(1_0_0/65%)] transition-[transform,background-color,box-shadow] duration-300 ease-[var(--ease-out-soft)] motion-reduce:transition-none dark:ring-1 dark:ring-white/10"
        style={{
          width: `calc((100% - 0.5rem - ${(count - 1) * 0.25}rem) / ${count})`,
          transform: `translateX(calc(${selectedIndex} * (100% + 0.25rem)))`,
        }}
      />
      {options.map((option) => {
        const selected = option.id === value;

        return (
          <Button
            key={option.id}
            type="button"
            variant="ghost"
            disabled={disabled}
            className={cn(
              "relative z-[1] inline-flex h-auto min-h-11 min-w-0 w-full shrink items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-center text-sm leading-none whitespace-normal shadow-none hover:bg-transparent",
              selected
                ? "bg-transparent font-semibold text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
            onClick={() => {
              if (selected) {
                return;
              }
              haptic("tick");
              onChange(option.id);
            }}
          >
            {option.icon}
            {option.label}
          </Button>
        );
      })}
    </div>
  );
}
