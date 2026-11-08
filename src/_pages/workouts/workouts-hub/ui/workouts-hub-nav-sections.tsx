"use client";

import type {
  CurrentMacroState,
  PhaseCircleProgress,
} from "@/entities/workout";
import { WorkoutsHubBarbellCard } from "./workouts-hub-barbell-card";
import { WorkoutsHubMacroCard } from "./workouts-hub-macro-card";
import { WorkoutsHubToolNav } from "./workouts-hub-tool-nav";

export function WorkoutsHubNavSections({
  macro,
  phaseCircle,
  phaseHint,
}: {
  macro: CurrentMacroState | null;
  phaseCircle: PhaseCircleProgress | null;
  phaseHint: string | null;
}) {
  return (
    <section className="card-surface animate-rise divide-y divide-border/70 px-5 py-2">
      <WorkoutsHubMacroCard
        macro={macro}
        phaseCircle={phaseCircle}
        phaseHint={phaseHint}
      />
      <WorkoutsHubToolNav />
      <WorkoutsHubBarbellCard />
    </section>
  );
}
