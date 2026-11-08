"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  EXERCISE_CATEGORY_LABELS,
  PROGRESS_HORIZON_OPTIONS,
  rankExerciseProgress,
  STRENGTH_LABEL,
} from "@/entities/workout";

import { cn } from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import { buttonVariants } from "@/shared/ui/button";
import { BarbellDoodle, DumbbellDoodle } from "@/shared/ui/doodles";
import { EmptyNote } from "@/shared/ui/empty-note";
import { ScreenError, ScreenLoading } from "@/shared/ui/screen-status";
import { Segmented } from "@/shared/ui/segmented";
import { ProgressExerciseList } from "./progress-exercise-list";
import { ProgressScreenLinks } from "./progress-screen-links";
import { ProgressSummaryCard } from "./progress-summary-card";
import { type ProgressFilter, useProgressScreen } from "./use-progress-screen";

const FILTERS: Array<{ id: ProgressFilter; label: string }> = [
  { id: "all", label: "Все" },
  { id: "base", label: EXERCISE_CATEGORY_LABELS.base },
  { id: "isolation", label: EXERCISE_CATEGORY_LABELS.isolation },
];

export function ProgressScreen() {
  const {
    progress,
    loading,
    error,
    load,
    filter,
    setFilter,
    horizon,
    setHorizon,
    horizonStart,
    today,
    openId,
    setOpenId,
    tracked,
    mixedCategories,
    visible,
    programIds,
  } = useProgressScreen();
  const ranked = useMemo(
    () => rankExerciseProgress(visible, programIds),
    [programIds, visible],
  );
  const listKey = `${filter}:${horizon}`;
  const [restKey, setRestKey] = useState<string | null>(null);
  const showRest = restKey === listKey;
  const shown = showRest ? ranked : ranked.slice(0, 8);
  const hiddenCount = ranked.length - shown.length;

  return (
    <div className="flex flex-col gap-4">
      <AppHeader
        title={STRENGTH_LABEL}
        subtitle="Сильнее ли стал"
        backHref="/workouts"
      />

      <div className="flex flex-col gap-4 px-4 pb-4">
        {loading ? <ScreenLoading /> : null}

        {!loading && error ? (
          <ScreenError message={error} onRetry={() => void load()} />
        ) : null}

        {!loading && progress && progress.exercises.length === 0 ? (
          <EmptyNote
            icon={<BarbellDoodle className="h-5 w-10" />}
            title="Пока нечего сравнивать"
            hint="Здесь появятся упражнения с записью из зала: сначала одна точка, потом линия. Максимум на раз задаётся в упражнениях или в первой тренировке."
            action={
              <Link
                href="/workouts/exercises"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-12 text-base",
                )}
              >
                Открыть упражнения
              </Link>
            }
          />
        ) : null}

        {!loading && progress && progress.exercises.length > 0 ? (
          <>
            <div className="animate-rise">
              <Segmented
                value={horizon}
                options={PROGRESS_HORIZON_OPTIONS}
                onChange={setHorizon}
              />
            </div>

            {mixedCategories ? (
              <div className="animate-rise">
                <Segmented
                  value={filter}
                  options={FILTERS}
                  onChange={setFilter}
                />
              </div>
            ) : null}

            {tracked.length === 0 ? (
              <EmptyNote
                icon={<DumbbellDoodle className="h-5 w-10" />}
                title="За эти дни зала не было"
                hint="Поставь «Всё» — там кривые с первой записи."
              />
            ) : (
              <ProgressSummaryCard
                lifetime={progress}
                tracked={tracked}
                filter={filter}
                mixedCategories={mixedCategories}
                horizon={horizon}
                from={horizonStart}
                to={today}
              />
            )}

            {visible.length === 0 && tracked.length > 0 ? (
              <p className="py-8 text-center text-muted-foreground">
                Нет упражнений в этой категории.
              </p>
            ) : (
              <ProgressExerciseList
                progress={progress}
                shown={shown}
                openId={openId}
                onToggleOpen={(exerciseId) =>
                  setOpenId((current) =>
                    current === exerciseId ? null : exerciseId,
                  )
                }
                hiddenCount={hiddenCount}
                onShowRest={() => setRestKey(listKey)}
              />
            )}

            <ProgressScreenLinks />
          </>
        ) : null}
      </div>
    </div>
  );
}
