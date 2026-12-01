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
    <ul className="surface-inset flex flex-col divide-y divide-border/55 px-3.5 py-2.5">
      {template.exercises.map((exercise) => {
        const full = catalog.get(exercise.id);
        const preview = full
          ? templateExerciseLoadPreview(template, full, phaseKey)
          : null;
        return (
          <li
            key={exercise.id}
            className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0"
          >
            <span className="min-w-0 truncate text-[0.9375rem] font-medium">
              {exerciseShortLabel(exercise.short_name, exercise.name)}
            </span>
            <AlignedPair
              beside
              leading={
                preview ? (
                  <span className="font-num text-base font-bold">
                    {formatWeight(preview.value)}
                  </span>
                ) : null
              }
              trailing={
                <span className="font-num text-sm font-medium text-muted-foreground">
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
