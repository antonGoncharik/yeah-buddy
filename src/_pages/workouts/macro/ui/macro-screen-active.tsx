"use client";

import { useState } from "react";
import type { CurrentMacroState } from "@/entities/workout";
import {
  type MacroAdvanceStep,
  macroAdvanceButtonLabel,
  phaseLabel,
} from "@/entities/workout";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { StickyActions } from "@/shared/ui/sticky-actions";
import { MacroPhaseHeader } from "./macro-phase-header";
import { MacroPhaseMaxes } from "./macro-phase-maxes";
import { MacroRecapCard } from "./macro-recap-card";

export function MacroScreenActiveMacro({
  state,
  justClosed,
  rows,
  drafts,
  nextTitle,
  transitionDate,
  setTransitionDate,
  error,
  advancing,
  advanceStep,
  onDraftChange,
  onCompleteWeek,
}: {
  state: CurrentMacroState & {
    macro: NonNullable<CurrentMacroState["macro"]>;
    phase: NonNullable<CurrentMacroState["phase"]>;
  };
  justClosed: boolean;
  rows: Array<{
    exerciseId: string;
    name: string;
    current: number;
    proposed: number;
    note: string;
  }>;
  drafts: Record<string, string>;
  nextTitle: string;
  transitionDate: string;
  setTransitionDate: (value: string) => void;
  error: string | null;
  advancing: boolean;
  advanceStep: MacroAdvanceStep | null;
  onDraftChange: (id: string, value: string) => void;
  onCompleteWeek: () => void;
}) {
  const [dateOpen, setDateOpen] = useState(false);

  return (
    <>
      {state.last_recap ? (
        <MacroRecapCard
          key={state.last_recap.macro_id}
          recap={state.last_recap}
          featured={justClosed}
        />
      ) : null}
      <MacroPhaseHeader
        state={{
          ...state,
          macro: state.macro,
          phase: state.phase,
        }}
      />

      <MacroPhaseMaxes
        nextTitle={nextTitle}
        rows={rows}
        drafts={drafts}
        onDraftChange={onDraftChange}
      />

      {dateOpen ? (
        <Input
          type="date"
          aria-label="Дата"
          value={transitionDate}
          onChange={(event) => setTransitionDate(event.target.value)}
          className="h-12 text-base"
        />
      ) : (
        <button
          type="button"
          className="self-start text-base text-muted-foreground"
          onClick={() => setDateOpen(true)}
        >
          Другая дата
        </button>
      )}

      {error ? (
        <p className="text-base leading-snug text-destructive">{error}</p>
      ) : null}

      <StickyActions>
        <Button
          type="button"
          className="h-14 text-lg"
          disabled={advancing}
          onClick={() => void onCompleteWeek()}
        >
          {macroAdvanceButtonLabel({
            advancing,
            step: advanceStep,
            lastInCycle: state.phase_circle?.last_in_cycle === true,
            phaseTitle: phaseLabel(state.phase.phase_type, state.phase.name),
          })}
        </Button>
      </StickyActions>
    </>
  );
}
