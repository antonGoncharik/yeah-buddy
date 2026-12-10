"use client";

import {
  ArrowLeftRight,
  Link2,
  MoreHorizontal,
  Trash2,
  Unlink2,
} from "lucide-react";
import { useState } from "react";
import type { SessionExerciseDetail } from "@/entities/workout";
import { SLOT_INTENSITY_LABELS } from "@/entities/workout";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { RemoveRowButton } from "@/shared/ui/remove-row-button";
import { SheetFrame } from "@/shared/ui/sheet-frame";
import { SortableIndex } from "@/shared/ui/sortable-list";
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [swapOpen, setSwapOpen] = useState(false);

  const actionCount = (onPair ? 1 : 0) + (onSwap ? 1 : 0) + (onRemove ? 1 : 0);
  const collapseToMenu = actionCount > 1;
  const exerciseName = item.exercise.short_name || item.exercise.name;

  return (
    <div className="flex w-full items-center gap-2">
      <SortableIndex />
      {supersetBadge ? (
        <span className="shrink-0 rounded-md bg-primary/14 px-1.5 py-0.5 font-num text-xs font-bold text-primary tabular-nums">
          {supersetBadge}
        </span>
      ) : null}
      <h3
        className={cn(
          "min-w-0 flex-1 font-semibold tracking-tight leading-snug",
          diaryCompact ? "text-base" : "text-lg",
        )}
      >
        {exerciseName}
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

      {collapseToMenu ? (
        <>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={disabled}
            aria-label="Действия с упражнением"
            className="size-9 shrink-0 rounded-xl text-muted-foreground hover:bg-muted/70 hover:text-foreground"
            onClick={() => {
              haptic("tap");
              setMenuOpen(true);
            }}
          >
            <MoreHorizontal className="size-4.5" aria-hidden />
          </Button>
          {menuOpen ? (
            <SheetFrame
              title={exerciseName}
              onCancel={() => setMenuOpen(false)}
            >
              <div className="flex flex-col gap-1.5">
                {onSwap ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-12 w-full justify-start gap-3 px-3.5 text-base font-medium"
                    onClick={() => {
                      haptic("tap");
                      setMenuOpen(false);
                      setSwapOpen(true);
                    }}
                  >
                    <ArrowLeftRight
                      className="size-4.5 text-muted-foreground"
                      aria-hidden
                    />
                    Заменить упражнение
                  </Button>
                ) : null}
                {onPair ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-12 w-full justify-start gap-3 px-3.5 text-base font-medium"
                    onClick={() => {
                      haptic("tap");
                      setMenuOpen(false);
                      onPair();
                    }}
                  >
                    {paired ? (
                      <Unlink2 className="size-4.5 text-primary" aria-hidden />
                    ) : (
                      <Link2
                        className="size-4.5 text-muted-foreground"
                        aria-hidden
                      />
                    )}
                    {paired ? "Разъединить суперсет" : "Сцепить в суперсет"}
                  </Button>
                ) : null}
                {onRemove ? (
                  <Button
                    type="button"
                    variant="destructive"
                    className="h-12 w-full justify-start gap-3 px-3.5 text-base font-medium"
                    onClick={() => {
                      haptic("tap");
                      setMenuOpen(false);
                      onRemove();
                    }}
                  >
                    <Trash2 className="size-4.5" aria-hidden />
                    Убрать из тренировки
                  </Button>
                ) : null}
              </div>
            </SheetFrame>
          ) : null}
          {onSwap ? (
            <SessionSwapSheet
              sessionId={item.session_id}
              sessionExerciseId={item.id}
              fromExerciseId={item.exercise_id}
              templateId={templateId}
              disabled={disabled}
              open={swapOpen}
              onOpenChange={setSwapOpen}
              hideTrigger
              onSwap={onSwap}
              onOfferTemplate={onOfferTemplate}
            />
          ) : null}
        </>
      ) : (
        <>
          {onPair ? (
            <button
              type="button"
              disabled={disabled}
              onClick={onPair}
              aria-label={
                paired ? "Разъединить суперсет" : "Сцепить в суперсет"
              }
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
        </>
      )}
    </div>
  );
}
