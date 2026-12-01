"use client";

import Link from "next/link";
import { firstPhaseLine } from "@/entities/nutrition";
import type { CurrentMacroState, PhaseType } from "@/entities/workout";
import {
  cycleTimeline,
  phaseEndHint,
  phaseHoldHint,
  phaseLabel,
  phaseLinkLabel,
} from "@/entities/workout";
import { FlavorNote } from "@/shared/ui/flavor-note";
import { CycleTimeline } from "./cycle-timeline";

export function MacroPhaseHeader({
  state,
  titleOverride = null,
  pendingTimelinePhase = null,
}: {
  state: CurrentMacroState & {
    macro: NonNullable<CurrentMacroState["macro"]>;
    phase: NonNullable<CurrentMacroState["phase"]>;
  };
  titleOverride?: string | null;
  pendingTimelinePhase?: { phase_type: PhaseType; name: string } | null;
}) {
  const pending = titleOverride != null;
  const holdHint =
    !pending && state.phase_circle ? phaseHoldHint(state.phase_circle) : null;
  const endHint =
    !pending && state.phase_circle ? phaseEndHint(state.phase_circle) : null;
  const phaseLine =
    !pending && state.phase_circle ? firstPhaseLine(state.phase_circle) : null;
  const timelineType =
    pendingTimelinePhase?.phase_type ?? state.phase.phase_type;
  const timelineName = pendingTimelinePhase?.name ?? state.phase.name;
  const steps = cycleTimeline(state.planned_cycle, timelineType, timelineName);

  return (
    <section className="card-surface flex flex-col gap-3 px-4 py-4">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-primary/12 px-2.5 py-0.5 text-xs font-semibold text-primary">
          Круг{" "}
          {phaseLinkLabel(
            state.macro.number,
            state.phase_circle,
            state.phase.phase_type,
            state.phase.name,
          )}
        </span>
        <Link
          href="/settings/formulas/cycle"
          className="text-sm font-medium text-primary"
        >
          Изменить недели
        </Link>
      </div>
      <h2 className="text-2xl font-semibold tracking-tight">
        {titleOverride ?? phaseLabel(state.phase.phase_type, state.phase.name)}
      </h2>
      {steps.length > 0 ? <CycleTimeline steps={steps} /> : null}
      <FlavorNote line={phaseLine} />
      {holdHint ? <p className="text-base leading-snug">{holdHint}</p> : null}
      {endHint ? <p className="text-base leading-snug">{endHint}</p> : null}
    </section>
  );
}
