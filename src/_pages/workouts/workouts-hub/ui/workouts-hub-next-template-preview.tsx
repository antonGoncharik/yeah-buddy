"use client";

import type {
  ExerciseWithMax,
  WorkoutTemplateDetail,
} from "@/entities/workout";
import {
  exerciseShortLabel,
  exercisesById,
  formatWeight,
  templateExerciseLoadPreview,
} from "@/entities/workout";
import { AlignedPair } from "@/shared/ui/aligned-pair";

export function WorkoutsHubNextTemplatePreview({
  template,
  exercises,
  phaseKey = null,
}: {
  template: WorkoutTemplateDetail;
  exercises: ExerciseWithMax[];
  phaseKey?: string | null;
}) {
  if (template.exercises.length === 0) {
    return null;
  }

  const catalog = exercisesById(exercises);

  return (
    <ul className="surface-inset flex flex-col divide-y divide-border/45 px-3 py-2">
      {template.exercises.map((exercise, index) => {
        const full = catalog.get(exercise.id);
        const preview = full
          ? templateExerciseLoadPreview(template, full, phaseKey)
          : null;
        return (
          <li
            key={exercise.id}
            className="flex items-center justify-between gap-2.5 py-1.5 first:pt-0 last:pb-0"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="font-num flex size-5 shrink-0 items-center justify-center rounded-md bg-muted/85 text-[11px] font-semibold text-muted-foreground">
                {index + 1}
              </span>
              <span className="min-w-0 truncate text-sm font-medium">
                {exerciseShortLabel(exercise.short_name, exercise.name)}
              </span>
            </span>
            <AlignedPair
              beside
              leading={
                preview ? (
                  <span className="font-num text-sm font-bold">
                    {formatWeight(preview.value)}
                  </span>
                ) : null
              }
              trailing={
                <span className="font-num text-xs font-medium text-muted-foreground">
                  {preview
                    ? preview.reps != null && preview.reps > 0
                      ? `× ${preview.reps}`
                      : "кг"
                    : "—"}
                </span>
              }
            />
          </li>
        );
      })}
    </ul>
  );
}
