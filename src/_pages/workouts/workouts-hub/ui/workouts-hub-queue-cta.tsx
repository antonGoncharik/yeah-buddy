"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type {
  ExerciseWithMax,
  WorkoutSession,
  WorkoutTemplateDetail,
} from "@/entities/workout";
import {
  hubQueueSecondaryActions,
  workoutTemplateSessionLine,
} from "@/entities/workout";
import { Button } from "@/shared/ui/button";
import { DumbbellDoodle } from "@/shared/ui/doodles";
import { MarkBadge } from "@/shared/ui/mark-badge";
import type { HubCreateTarget } from "./use-hub-session-actions";
import { WorkoutsHubNextTemplatePreview } from "./workouts-hub-next-template-preview";
import { WorkoutsHubQueueSecondaryButtons } from "./workouts-hub-queue-secondary-buttons";

export function WorkoutsHubQueueCta({
  session,
  nextTemplate,
  followingTemplate,
  exercises,
  nextCanStart,
  creating,
  skipping,
  canUnskip,
  canBackfillYesterday,
  onStart,
  onSkip,
  onUnskip,
  onBackfill,
  canPostpone = false,
  postponing = false,
  onPostpone,
  laterNames = [],
  phaseKey = null,
}: {
  session: WorkoutSession | null;
  nextTemplate: WorkoutTemplateDetail | null;
  followingTemplate: WorkoutTemplateDetail | null;
  exercises: ExerciseWithMax[];
  phaseKey?: string | null;
  nextCanStart: boolean;
  creating: HubCreateTarget | null;
  skipping: boolean;
  canUnskip: boolean;
  canBackfillYesterday: boolean;
  onStart: () => void;
  onSkip: (following: WorkoutTemplateDetail) => void;
  onUnskip: () => void;
  onBackfill: () => void;
  canPostpone?: boolean;
  postponing?: boolean;
  onPostpone?: () => void;
  laterNames?: string[];
}) {
  const busy = creating != null || skipping;
  const startLabel = creating === "today" ? "Открываю…" : "Начать";
  const backfillLabel =
    creating === "yesterday" ? "Записываю…" : "Записать вчера";
  const canSkip =
    followingTemplate != null &&
    nextTemplate != null &&
    followingTemplate.id !== nextTemplate.id;
  const secondary = hubQueueSecondaryActions({
    canUnskip,
    canSkip,
    canBackfill: canBackfillYesterday && nextCanStart,
    skipping,
    backfillLabel,
    onUnskip,
    onSkip: () => {
      if (followingTemplate) {
        onSkip(followingTemplate);
      }
    },
    onBackfill,
  });
  const queueActions = secondary.slice();
  if (canPostpone && onPostpone) {
    const postpone = {
      key: "postpone",
      label: postponing ? "Переношу…" : "На завтра",
      onClick: onPostpone,
    };
    const beside = queueActions.findIndex(
      (item) => item.key === "skip" || item.key === "unskip",
    );
    if (beside >= 0) {
      queueActions.splice(beside + 1, 0, postpone);
    } else {
      queueActions.unshift(postpone);
    }
  }

  if (session) {
    if (!nextTemplate || !canBackfillYesterday || !nextCanStart) {
      return null;
    }
    return (
      <Button
        type="button"
        variant="ghost"
        className="h-11 w-full max-w-full text-base text-muted-foreground"
        disabled={busy}
        onClick={onBackfill}
      >
        {backfillLabel}
      </Button>
    );
  }

  if (!nextTemplate) {
    return null;
  }

  const outlineLine = workoutTemplateSessionLine(nextTemplate);

  return (
    <section className="card-surface animate-rise flex flex-col gap-3.5 border-primary/20 bg-[linear-gradient(155deg,color-mix(in_oklch,var(--primary)_8%,var(--card)),var(--card)_52%)] px-4 py-4">
      <div className="flex items-start gap-3">
        <MarkBadge>
          <DumbbellDoodle />
        </MarkBadge>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold tracking-[0.06em] text-primary uppercase">
            Сегодня · по плану
          </p>
          <h2 className="mt-0.5 text-2xl font-bold leading-tight tracking-[-0.025em]">
            {nextTemplate.name}
          </h2>
          {outlineLine ? (
            <p className="mt-0.5 text-sm text-muted-foreground">
              {outlineLine}
            </p>
          ) : null}
        </div>
      </div>

      <WorkoutsHubNextTemplatePreview
        template={nextTemplate}
        exercises={exercises}
        phaseKey={phaseKey}
      />

      {!nextCanStart ? (
        <p className="text-sm leading-snug text-muted-foreground">
          В этой тренировке нет упражнений с планом подходов. Добавь их в
          программе.
        </p>
      ) : null}

      {nextCanStart ? (
        <Button
          type="button"
          className="h-14 text-lg font-semibold"
          disabled={busy}
          onClick={onStart}
        >
          {startLabel}
        </Button>
      ) : null}

      <WorkoutsHubQueueSecondaryButtons
        actions={queueActions}
        busy={busy || postponing}
      />

      {laterNames.length > 0 ? (
        <div className="flex flex-col gap-1">
          {laterNames.map((name, index) => (
            <p key={name} className="text-sm text-muted-foreground">
              {index === 0 ? "Потом" : "Дальше"} {name}
            </p>
          ))}
        </div>
      ) : null}

      <Link
        href="/workouts/schedule"
        className="inline-flex items-center gap-1 self-start text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        Изменить программу
        <ChevronRight className="size-4" aria-hidden />
      </Link>
    </section>
  );
}
