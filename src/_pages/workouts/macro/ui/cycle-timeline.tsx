"use client";

import type { CycleTimelineStep } from "@/entities/workout";
import { cn } from "@/shared/lib/core";

export function CycleTimeline({ steps }: { steps: CycleTimelineStep[] }) {
  if (steps.length === 0) {
    return null;
  }

  return (
    <ol className="flex flex-wrap items-center gap-1.5">
      {steps.map((step, index) => (
        <li key={step.key} className="flex items-center gap-1.5">
          {index > 0 ? (
            <span className="text-xs text-muted-foreground/60" aria-hidden>
              →
            </span>
          ) : null}
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium",
              step.state === "current"
                ? "bg-primary/14 font-semibold text-primary ring-1 ring-inset ring-primary/25"
                : step.state === "completed"
                  ? "bg-muted/85 text-muted-foreground"
                  : "bg-muted/45 text-muted-foreground/80",
            )}
          >
            {step.state === "current" ? (
              <span aria-hidden className="size-1.5 rounded-full bg-primary" />
            ) : step.state === "completed" ? (
              <span aria-hidden className="text-[10px]">
                ✓
              </span>
            ) : null}
            {step.name}
          </span>
        </li>
      ))}
    </ol>
  );
}
