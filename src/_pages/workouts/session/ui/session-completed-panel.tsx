"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  LIGHT_WEIGHT_LINE,
  sessionDoneLead,
  sessionRaiseLine,
} from "@/entities/nutrition";
import type { JoyLift } from "@/entities/share";
import type { UserSex } from "@/entities/user";
import type {
  EaseWeekKind,
  PhaseCircleProgress,
  SessionBeat,
  SessionExerciseDetail,
  SessionFeel,
  SessionMaxRaiseOffer,
} from "@/entities/workout";
import {
  buildSessionCompletedCopy,
  easeWeekMessage,
  formatTonnage,
} from "@/entities/workout";
import { Button } from "@/shared/ui/button";
import { FlavorNote } from "@/shared/ui/flavor-note";
import { JoyShareButton } from "@/widgets/share";
import { CircleOpenedNote } from "@/widgets/workout";
import { SessionCompletedPanelHeader } from "./session-completed-panel-header";
import { SessionFeelPicker } from "./session-feel-picker";
import { SessionMuscleMini } from "./session-muscle-mini";
import { useSessionCompletedSplash } from "./use-session-completed-splash";

export function SessionCompletedPanel({
  abovePlan,
  nextName,
  phaseHint,
  holdHint,
  feel,
  inCycle,
  raiseOffers,
  completedSessions,
  lastCompletedBefore,
  sessionDate,
  phaseCircle,
  beat,
  circleOpen,
  phaseId,
  workLift,
  busy,
  onCorrect,
  onFeel,
  onRaise,
  easeWeek = null,
  onEase,
  sessionExercises = [],
  figureSex = null,
}: {
  abovePlan: boolean;
  nextName: string | null;
  phaseHint: string | null;
  holdHint: string | null;
  feel: SessionFeel | null;
  inCycle: boolean;
  raiseOffers: SessionMaxRaiseOffer[];
  completedSessions: number;
  lastCompletedBefore: string | null;
  sessionDate: string;
  phaseCircle: PhaseCircleProgress | null;
  beat: SessionBeat | null;
  circleOpen: boolean;
  phaseId: string | null;
  workLift: JoyLift | null;
  busy: boolean;
  onCorrect: () => void;
  onFeel: (value: SessionFeel | null) => void;
  onRaise: () => Promise<boolean>;
  easeWeek?: EaseWeekKind | null;
  onEase?: () => Promise<boolean>;
  sessionExercises?: SessionExerciseDetail[];
  figureSex?: UserSex | null;
}) {
  const copy = useMemo(
    () =>
      buildSessionCompletedCopy({
        feel,
        completedSessions,
        lastCompletedBefore,
        sessionDate,
        phaseCircle,
        beat,
        workLift,
        raiseOffers,
      }),
    [
      beat,
      completedSessions,
      feel,
      lastCompletedBefore,
      phaseCircle,
      raiseOffers,
      sessionDate,
      workLift,
    ],
  );
  const splash = useSessionCompletedSplash(feel);
  const sessionStats = useMemo(() => {
    let sets = 0;
    let tonnage = 0;
    for (const ex of sessionExercises) {
      for (const set of ex.sets) {
        if (set.set_type !== "work" || !set.is_completed) {
          continue;
        }
        sets += 1;
        const kg = set.actual_weight ?? set.planned_weight ?? 0;
        const reps = set.actual_reps ?? set.planned_reps ?? 0;
        if (kg > 0 && reps > 0) {
          tonnage += kg * reps;
        }
      }
    }
    return { sets, tonnage: Math.round(tonnage) };
  }, [sessionExercises]);

  return (
    <section className="card-surface animate-rise flex flex-col gap-3.5 border-primary/25 bg-[color-mix(in_oklch,var(--primary)_5%,var(--card))] px-4 py-4">
      <SessionCompletedPanelHeader
        feel={feel}
        easyPointer={splash.easyPointer}
        barbellPointer={splash.barbellPointer}
        extraPlate={splash.extraPlate}
      />
      {sessionStats.sets > 0 ? (
        <div
          className={
            sessionStats.tonnage > 0
              ? "surface-inset grid grid-cols-2 gap-3 px-3.5 py-2.5"
              : "surface-inset flex items-baseline justify-between gap-3 px-3.5 py-2.5"
          }
        >
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Рабочие подходы
            </p>
            <p className="font-num mt-0.5 text-lg font-bold">
              {sessionStats.sets}
            </p>
          </div>
          {sessionStats.tonnage > 0 ? (
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Тоннаж
              </p>
              <p className="font-num mt-0.5 text-lg font-bold">
                {formatTonnage(sessionStats.tonnage)}{" "}
                <span className="font-sans text-xs font-medium text-muted-foreground">
                  кг
                </span>
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
      <FlavorNote
        line={sessionDoneLead(feel)}
        className="text-muted-foreground"
      />
      <FlavorNote
        line={splash.lightWeight ? LIGHT_WEIGHT_LINE : null}
        className="text-foreground"
      />
      <FlavorNote line={copy.milestone} className="text-foreground" />
      <CircleOpenedNote phaseId={phaseId} open={circleOpen} />
      <FlavorNote line={copy.beatLine} className="text-foreground" />
      <FlavorNote line={copy.phase} className="text-foreground" />
      <FlavorNote line={copy.comeback} className="text-foreground" />
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-muted-foreground">Как прошло</p>
        <SessionFeelPicker value={feel} disabled={busy} onChange={onFeel} />
      </div>
      {copy.joy ? (
        <JoyShareButton moment={copy.joy} lift={copy.shareLift} />
      ) : null}
      <SessionMuscleMini exercises={sessionExercises} figureSex={figureSex} />
      {copy.canRaise && abovePlan ? (
        <p className="text-base leading-relaxed">
          {sessionRaiseLine(true, feel)}
        </p>
      ) : null}
      {inCycle && !holdHint && (feel === "easy" || abovePlan) ? (
        <p className="text-base leading-relaxed text-muted-foreground">
          {phaseCircle?.increases_on_end
            ? "Максимум решится, когда закроешь эту неделю."
            : "На этой неделе максимум не меняется."}
        </p>
      ) : null}
      {holdHint ? (
        <p className="text-base leading-relaxed">{holdHint}</p>
      ) : null}
      {easeWeek && feel === "miss" && onEase ? (
        <>
          <p className="text-base leading-relaxed">
            {easeWeekMessage(easeWeek)}
          </p>
          <Button
            type="button"
            variant="secondary"
            className="h-12 text-base"
            disabled={busy}
            onClick={() => void onEase()}
          >
            {busy ? "Открываю…" : "Неделя легче"}
          </Button>
        </>
      ) : null}
      {copy.canRaise ? (
        <Button
          type="button"
          className="h-12 text-base"
          disabled={busy}
          onClick={() => void splash.raise(onRaise)}
        >
          {busy ? "Поднимаю…" : "Поднять максимум"}
        </Button>
      ) : null}
      {nextName ? (
        <p className="text-base text-muted-foreground">Дальше {nextName}</p>
      ) : null}
      {phaseHint ? (
        <p className="text-base text-muted-foreground">{phaseHint}</p>
      ) : null}
      <div className="flex flex-col gap-2">
        {phaseHint ? (
          <Link
            href="/workouts/macro"
            className="text-base font-medium text-primary"
          >
            {phaseCircle?.increases_on_end && phaseCircle.suggest_end
              ? "Закрыть неделю"
              : "Открыть цикл"}
          </Link>
        ) : null}
        <Button
          type="button"
          variant="outline"
          className="h-12 text-base"
          disabled={busy}
          onClick={onCorrect}
        >
          Поправить
        </Button>
      </div>
    </section>
  );
}
