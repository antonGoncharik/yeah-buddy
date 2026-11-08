"use client";

import type { ExerciseWithMax } from "@/entities/workout";
import { ExerciseTrackEmbeddedCard } from "./exercise-track-embedded-card";
import { ExerciseTrackStandaloneCard } from "./exercise-track-standalone-card";

/** Working kilograms for slots that use kg, same role as 1RM for percent. */
export function ExerciseTrackCard({
  exercise,
  embedded = false,
}: {
  exercise: ExerciseWithMax;
  embedded?: boolean;
}) {
  if (embedded) {
    return <ExerciseTrackEmbeddedCard exercise={exercise} />;
  }
  return <ExerciseTrackStandaloneCard exercise={exercise} />;
}
