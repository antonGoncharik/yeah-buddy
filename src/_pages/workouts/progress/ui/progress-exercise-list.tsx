"use client";

import { useCallback, useRef } from "react";
import type { ExerciseProgress, StrengthProgress } from "@/entities/workout";
import { isNewPeak } from "@/entities/workout";

import { ProgressExerciseCard } from "./progress-exercise-card";

export function ProgressExerciseList({
  progress,
  shown,
  openId,
  onToggleOpen,
  hiddenCount,
  onShowRest,
}: {
  progress: StrengthProgress;
  shown: ExerciseProgress[];
  openId: string | null;
  onToggleOpen: (exerciseId: string) => void;
  hiddenCount: number;
  onShowRest: () => void;
}) {
  const onToggleOpenRef = useRef(onToggleOpen);
  onToggleOpenRef.current = onToggleOpen;
  const onToggle = useCallback((exerciseId: string) => {
    onToggleOpenRef.current(exerciseId);
  }, []);

  if (shown.length === 0 && hiddenCount === 0) {
    return null;
  }

  return (
    <>
      <ul className="animate-rise flex flex-col gap-2.5">
        {shown.map((item) => {
          const lifetime = progress.exercises.find(
            (row) => row.exercise_id === item.exercise_id,
          );
          return (
            <li key={item.exercise_id}>
              <ProgressExerciseCard
                item={item}
                record={lifetime ? isNewPeak(lifetime, item) : false}
                open={openId === item.exercise_id}
                onToggle={onToggle}
              />
            </li>
          );
        })}
      </ul>
      {hiddenCount > 0 ? (
        <button
          type="button"
          className="card-surface flex h-11 items-center justify-center text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground active:scale-[0.98]"
          onClick={onShowRest}
        >
          Ещё <span className="font-num ml-1">{hiddenCount}</span>
        </button>
      ) : null}
    </>
  );
}
