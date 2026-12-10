"use client";

import { useLayoutEffect, useRef } from "react";
import type { SessionDetail } from "@/entities/workout";
import {
  formatRestClock,
  upcomingWorkLine,
  upcomingWorkPlates,
} from "@/entities/workout";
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
  const shown = restLeft != null || showRestButton || showCompleteButton;
  const footerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const node = footerRef.current;
    if (!shown || !node) {
      document.documentElement.style.removeProperty("--session-sticky-height");
      return;
    }

    const write = () => {
      document.documentElement.style.setProperty(
        "--session-sticky-height",
        `${node.offsetHeight}px`,
      );
    };
    write();
    const observer = new ResizeObserver(write);
    observer.observe(node);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--session-sticky-height");
    };
  }, [shown]);

  if (!shown) {
    return null;
  }

  const upcoming = detail.exercises.map((item) => ({
    name: item.exercise.short_name || item.exercise.name,
    sets: item.sets,
  }));

  return (
    <StickyActions ref={footerRef} className="[&>div]:gap-2">
      {restLeft != null && openSetIds.length > 0 ? (
        <div
          data-rest-timer
          data-rest-banner
          className="flex h-12 items-center justify-between gap-3 rounded-2xl border border-primary/15 bg-[color-mix(in_oklch,var(--primary)_13%,var(--card))] px-3"
        >
          <p className="min-w-0 truncate text-base font-semibold">
            Отдых <span className="font-num">{formatRestClock(restLeft)}</span>
          </p>
          <button
            type="button"
            className="shrink-0 text-base font-semibold"
            onClick={onRestStop}
          >
            Стоп
          </button>
        </div>
      ) : null}
      {restLeft != null && openSetIds.length === 0 ? (
        <div data-keyboard-secondary data-rest-timer>
          <RestBar
            away={restFinishedAway}
            left={restLeft}
            targetKg={loadTarget}
            plates={upcomingWorkPlates(upcoming, openSetIds)}
            nextLine={upcomingWorkLine(upcoming, openSetIds)}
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
          data-rest-banner
          className="h-12 w-full text-base font-semibold"
          onClick={() => onRestStart(focusExerciseId)}
        >
          Отдых{" "}
          <span className="font-num">{formatRestClock(lastRestSeconds)}</span>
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
