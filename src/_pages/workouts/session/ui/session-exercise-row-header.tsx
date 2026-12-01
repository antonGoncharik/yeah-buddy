"use client";

import { Link2, Unlink2 } from "lucide-react";
import type { SessionExerciseDetail } from "@/entities/workout";
import { SLOT_INTENSITY_LABELS } from "@/entities/workout";
import { cn } from "@/shared/lib/core";
import { RemoveRowButton } from "@/shared/ui/remove-row-button";
import { SessionSwapSheet } from "./session-swap-sheet";

export function SessionExerciseRowHeader({
  item,
  diaryCompact,
  disabled,
  templateId,
  supersetBadge = null,
  paired = false,
  onPair,
  onSwap,
  onOfferTemplate,
  onRemove,
}: {
  item: SessionExerciseDetail;
  diaryCompact: boolean;
  disabled: boolean;
  templateId: string | null;
  supersetBadge?: string | null;
  paired?: boolean;
  onPair?: () => void;
  onSwap?: (sessionExerciseId: string, exerciseId: string) => Promise<boolean>;
  onOfferTemplate?: (offer: {
    fromExerciseId: string;
    exerciseId: string;
    name: string;
  }) => void;
  onRemove?: () => void;
}) {
  return (
    <div className="flex w-full items-center gap-2">
      {supersetBadge ? (
        <span className="shrink-0 rounded-md bg-primary/14 px-1.5 py-0.5 font-num text-xs font-bold text-primary tabular-nums">
          {supersetBadge}
        </span>
      ) : null}
      <h3
        className={cn(
          "min-w-0 flex-1 font-semibold tracking-tight",
          diaryCompact ? "text-base leading-tight" : "text-xl",
        )}
      >
        {item.exercise.short_name || item.exercise.name}
      </h3>
      {item.intensity ? (
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
            item.intensity === "heavy"
              ? "bg-destructive/12 text-destructive"
              : "bg-primary/12 text-primary",
          )}
        >
          {SLOT_INTENSITY_LABELS[item.intensity].toLowerCase()}
        </span>
      ) : null}
      {onPair ? (
        <button
          type="button"
          disabled={disabled}
          onClick={onPair}
          aria-label={paired ? "Разъединить суперсет" : "Сцепить в суперсет"}
          className={cn(
            "inline-flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-50",
            paired
              ? "bg-primary/12 text-primary hover:bg-primary/18"
              : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
          )}
        >
          {paired ? (
            <Unlink2 className="size-4" aria-hidden />
          ) : (
            <Link2 className="size-4" aria-hidden />
          )}
        </button>
      ) : null}
      {onSwap ? (
        <SessionSwapSheet
          sessionId={item.session_id}
          sessionExerciseId={item.id}
          fromExerciseId={item.exercise_id}
          templateId={templateId}
          disabled={disabled}
          onSwap={onSwap}
          onOfferTemplate={onOfferTemplate}
        />
      ) : null}
      {onRemove ? (
        <RemoveRowButton disabled={disabled} onClick={onRemove} />
      ) : null}
    </div>
  );
}
