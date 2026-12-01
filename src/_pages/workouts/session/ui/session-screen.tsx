"use client";

import { useRef, useState } from "react";
import {
  restExerciseFor,
  restLoadTargetKg,
  sessionScreenContentPadding,
} from "@/entities/workout";
import { AppHeader } from "@/shared/ui/app-header";
import { Button } from "@/shared/ui/button";
import { ScreenLoading } from "@/shared/ui/screen-status";
import { SessionScreenBody } from "./session-screen-body";
import { SessionScreenStickyFooter } from "./session-screen-sticky-footer";
import { SessionTemplateSwapSheet } from "./session-template-swap-sheet";
import { useRestTimer } from "./use-rest-timer";
import { useSessionExercisePairs } from "./use-session-exercise-pairs";
import { useSessionScreen } from "./use-session-screen";

export function SessionScreen() {
  const screen = useSessionScreen();
  const {
    loading,
    error,
    detail,
    load,
    session,
    title,
    subtitle,
    showStickyComplete,
    busy,
    complete,
  } = screen;

  const { pairs, setPairs } = useSessionExercisePairs(
    session?.id,
    detail?.exercises,
  );
  const [templateOffer, setTemplateOffer] = useState<{
    fromExerciseId: string;
    exerciseId: string;
    name: string;
  } | null>(null);

  const closing = useRef(false);
  const rest = useRestTimer(session?.id ?? null, session?.status === "planned");
  const canRest = session?.status === "planned" && !busy;
  const focusExerciseId = detail
    ? (restExerciseFor(detail, screen.openSetIds) ?? rest.exerciseId)
    : rest.exerciseId;
  const loadTarget = restLoadTargetKg(detail?.exercises ?? [], focusExerciseId);
  const workSetsTotal =
    session?.status === "planned" && detail
      ? detail.exercises.reduce(
          (sum, ex) =>
            sum + ex.sets.filter((set) => set.set_type === "work").length,
          0,
        )
      : 0;
  const workSetsDone =
    session?.status === "planned" && detail
      ? detail.exercises.reduce(
          (sum, ex) =>
            sum +
            ex.sets.filter((set) => set.set_type === "work" && set.is_completed)
              .length,
          0,
        )
      : 0;

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-1">
        <AppHeader title={title} subtitle={subtitle} backHref="/workouts" />
        {workSetsTotal > 0 ? (
          <div className="screen-pad-x flex items-center gap-2.5 pb-1">
            <div
              aria-hidden
              className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-primary/14"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-400 ease-[var(--ease-out-soft)] motion-reduce:transition-none"
                style={{
                  width: `${Math.round((workSetsDone / workSetsTotal) * 100)}%`,
                }}
              />
            </div>
            <span className="font-num shrink-0 text-xs font-semibold text-muted-foreground">
              {workSetsDone}/{workSetsTotal}
            </span>
          </div>
        ) : null}
      </div>

      <div
        className={sessionScreenContentPadding(showStickyComplete, rest.left)}
      >
        {loading ? <ScreenLoading /> : null}

        {!loading && error && !detail ? (
          <div className="animate-rise flex flex-col items-center gap-3 py-12">
            <p className="text-center font-medium">{error}</p>
            <Button
              className="h-12 min-w-40 text-base"
              onClick={() => void load()}
            >
              Повторить
            </Button>
          </div>
        ) : null}

        {!loading && session && detail ? (
          <SessionScreenBody
            screen={screen}
            session={session}
            detail={detail}
            pairs={pairs}
            setPairs={setPairs}
            onOfferTemplate={setTemplateOffer}
            startRest={(id) => rest.start(id)}
          />
        ) : null}
      </div>

      {showStickyComplete && detail ? (
        <SessionScreenStickyFooter
          detail={detail}
          busy={busy}
          openSetIds={screen.openSetIds}
          restLeft={rest.left}
          restFinishedAway={rest.finishedAway}
          loadTarget={loadTarget}
          restRound={rest.round}
          canRest={canRest}
          focusExerciseId={focusExerciseId}
          lastRestSeconds={
            focusExerciseId ? rest.lastSeconds(focusExerciseId) : 0
          }
          onComplete={async () => {
            if (busy || closing.current) {
              return;
            }
            closing.current = true;
            try {
              await complete();
            } finally {
              closing.current = false;
            }
          }}
          onRestAdd={rest.add}
          onRestSubtract={rest.subtract}
          onRestStop={rest.stop}
          onRestRestart={rest.restart}
          onRestStart={(id) => rest.start(id)}
        />
      ) : null}

      {templateOffer && session ? (
        <SessionTemplateSwapSheet
          session={session}
          offer={templateOffer}
          onClose={() => setTemplateOffer(null)}
        />
      ) : null}
    </div>
  );
}
