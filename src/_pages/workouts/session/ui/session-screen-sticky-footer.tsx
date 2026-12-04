"use client";

import type { SessionDetail } from "@/entities/workout";
import { formatRestClock, upcomingWorkLine } from "@/entities/workout";
import { Button } from "@/shared/ui/button";
import { StickyActions } from "@/shared/ui/sticky-actions";
import { RestBar } from "./rest-bar";

export function SessionScreenStickyFooter({
  detail,
  busy,
  openSetIds,
  restLeft,
  restFinishedAway,
  loadTarget,
  restRound,
  canRest,
  showCompleteButton = true,
  focusExerciseId,
  lastRestSeconds,
  onComplete,
  onRestAdd,
  onRestSubtract,
  onRestStop,
  onRestRestart,
  onRestStart,
}: {
  detail: SessionDetail;
  busy: boolean;
  openSetIds: string[];
  restLeft: number | null;
  restFinishedAway: boolean;
  loadTarget: number;
  restRound: number;
  canRest: boolean;
  showCompleteButton?: boolean;
  focusExerciseId: string | null;
  lastRestSeconds: number;
  onComplete: () => Promise<void>;
  onRestAdd: () => void;
  onRestSubtract: () => void;
  onRestStop: () => void;
  onRestRestart: () => void;
  onRestStart: (exerciseId: string) => void;
}) {
  const planned = detail.session.status === "planned";
  const showRestButton = canRest && restLeft == null && focusExerciseId != null;

  if (restLeft == null && !showRestButton && !showCompleteButton) {
    return null;
  }

  return (
    <StickyActions className="[&>div]:gap-2">
      {restLeft != null ? (
        <div data-keyboard-secondary>
          <RestBar
            away={restFinishedAway}
            left={restLeft}
            targetKg={loadTarget}
            nextLine={upcomingWorkLine(
              detail.exercises.map((item) => ({
                name: item.exercise.short_name || item.exercise.name,
                sets: item.sets,
              })),
              openSetIds,
            )}
            round={restRound}
            onAdd={onRestAdd}
            onSubtract={onRestSubtract}
            onStop={onRestStop}
            onRestart={onRestRestart}
          />
        </div>
      ) : null}
      {showRestButton && focusExerciseId ? (
        <Button
          type="button"
          variant="secondary"
          className="h-11 w-full text-sm font-semibold"
          onClick={() => onRestStart(focusExerciseId)}
        >
          Отдых {formatRestClock(lastRestSeconds)}
        </Button>
      ) : null}
      {showCompleteButton ? (
        <Button
          type="button"
          className="h-13 w-full text-base font-semibold"
          disabled={busy || detail.exercises.length === 0}
          onClick={() => void onComplete()}
        >
          {busy ? "Сохраняю…" : planned ? "Готово" : "Сохранить"}
        </Button>
      ) : null}
    </StickyActions>
  );
}
