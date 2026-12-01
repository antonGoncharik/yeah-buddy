"use client";

import type { ReactNode } from "react";
import type { WorkoutSet } from "@/entities/workout";
import {
  formatVisibleSetLine,
  type SetDraft,
  visibleSetRirLabel,
} from "@/entities/workout";
import { cn } from "@/shared/lib/core";
import { SessionSetDoneButton } from "./session-set-done-button";

export function SessionSetButtons({
  sets,
  drafts,
  showActual,
  disabled,
  tone,
  openIds = [],
  testSetId = null,
  onPick,
  onToggleDone,
  renderAfter,
}: {
  sets: WorkoutSet[];
  drafts?: Record<string, SetDraft>;
  showActual: boolean;
  disabled: boolean;
  tone: "warmup" | "work";
  /** Sets whose editor is open; drawn as selected. */
  openIds?: string[];
  testSetId?: string | null;
  onPick: (ids: string[]) => void;
  /** Mark a working set done and let the caller start rest. */
  onToggleDone?: (set: WorkoutSet) => void;
  /** Rendered right under a set, e.g. the editor for the tapped one. */
  renderAfter?: (set: WorkoutSet) => ReactNode;
}) {
  const labels = sets.map((set) =>
    formatVisibleSetLine(set, drafts?.[set.id], { showActual }),
  );
  const rirLabels = sets.map((set) =>
    tone === "work"
      ? visibleSetRirLabel(set, drafts?.[set.id], showActual)
      : null,
  );

  return (
    <ol className="flex w-full flex-col gap-1">
      {sets.map((set, index) => {
        const open = openIds.includes(set.id);
        const completed = set.is_completed && !open;
        const line = open ? (
          <>
            <span className="font-num w-5 shrink-0 text-xs font-semibold text-primary">
              {index + 1}
            </span>
            <span className="font-num min-w-0 text-xl font-bold text-primary">
              {labels[index]}
            </span>
            {set.id === testSetId ? (
              <span className="rounded-md bg-primary/12 px-1.5 py-0.5 text-xs font-semibold text-primary">
                тест
              </span>
            ) : null}
            {rirLabels[index] ? (
              <span className="font-num text-sm font-medium text-muted-foreground">
                {rirLabels[index]}
              </span>
            ) : null}
          </>
        ) : (
          <>
            <span className="font-num w-5 shrink-0 text-xs font-medium text-muted-foreground">
              {index + 1}
            </span>
            <span
              className={cn(
                "font-num transition-colors duration-200",
                tone === "work"
                  ? completed
                    ? "min-w-0 text-lg font-semibold text-muted-foreground"
                    : "min-w-0 text-xl font-bold text-foreground"
                  : "text-base text-muted-foreground",
              )}
            >
              {labels[index]}
            </span>
            {set.id === testSetId ? (
              <span className="rounded-md bg-primary/12 px-1.5 py-0.5 text-xs font-semibold text-primary">
                тест
              </span>
            ) : null}
            {rirLabels[index] ? (
              <span className="font-num text-sm text-muted-foreground">
                {rirLabels[index]}
              </span>
            ) : null}
          </>
        );

        return (
          <li
            key={set.id}
            className={cn(
              "flex flex-col gap-1",
              open &&
                "-mx-2 rounded-2xl border border-primary/20 bg-primary/[0.06] px-2.5 py-1.5",
            )}
          >
            <div className="flex items-center">
              {onToggleDone && !disabled ? (
                <SessionSetDoneButton
                  done={set.is_completed}
                  label={
                    set.is_completed
                      ? `Подход ${index + 1} сделан`
                      : `Отметить подход ${index + 1}`
                  }
                  onClick={() => onToggleDone(set)}
                />
              ) : null}
              {disabled ? (
                <div className="flex min-h-11 w-full items-center gap-2.5 rounded-lg">
                  {line}
                </div>
              ) : (
                <button
                  type="button"
                  aria-expanded={open}
                  className={cn(
                    "-mx-2 flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 text-left transition-colors",
                    open ? "" : "hover:bg-muted/50",
                  )}
                  onClick={() => onPick([set.id])}
                >
                  {line}
                </button>
              )}
            </div>
            {open ? renderAfter?.(set) : null}
          </li>
        );
      })}
    </ol>
  );
}
