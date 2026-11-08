"use client";

import type {
  CurrentMacroState,
  PhaseCircleProgress,
} from "@/entities/workout";
import { CYCLE_LABEL, phaseLinkLabel } from "@/entities/workout";
import { WeekDoodle } from "@/shared/ui/doodles";
import { NavRow } from "@/shared/ui/nav-row";
import { CircleOpenedNote } from "@/widgets/workout";

export function WorkoutsHubMacroCard({
  macro,
  phaseCircle,
  phaseHint,
}: {
  macro: CurrentMacroState | null;
  phaseCircle: PhaseCircleProgress | null;
  phaseHint: string | null;
}) {
  if (macro?.macro && macro.phase) {
    const progress = phaseCircle ?? macro.phase_circle;
    return (
      <div>
        <NavRow
          href="/workouts/macro"
          title={CYCLE_LABEL}
          hint={
            phaseHint ??
            phaseLinkLabel(
              macro.macro.number,
              progress,
              macro.phase.phase_type,
              macro.phase.name,
            )
          }
          icon={<WeekDoodle />}
        />
        <CircleOpenedNote
          phaseId={macro.phase.id}
          open={progress?.opened_itself === true}
        />
      </div>
    );
  }

  if (macro && macro.planned_cycle.length > 0) {
    return (
      <NavRow
        href="/workouts/macro"
        title={CYCLE_LABEL}
        hint="Ещё не запущены"
        icon={<WeekDoodle />}
      />
    );
  }

  return null;
}
