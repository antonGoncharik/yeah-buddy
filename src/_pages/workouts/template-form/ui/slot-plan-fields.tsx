"use client";

import { useEffect, useRef, useState } from "react";
import type { ExerciseWithMax, SlotLoad } from "@/entities/workout";
import {
  formatRepsRange,
  formatWeight,
  parseDecimal,
  parseRepsRange,
  SLOT_LOAD_HINTS,
  trackSummary,
} from "@/entities/workout";
import { handleNumericEnter } from "@/shared/lib/form";
import { Input } from "@/shared/ui/input";

export function loadHint(load: SlotLoad, exercise: ExerciseWithMax): string {
  if (load.type === "track") {
    return exercise.track
      ? `На штанге ${trackSummary(exercise.track)}.`
      : "Килограммы на штанге — в карточке упражнения.";
  }
  if (load.type === "percent" || load.type === "orm") {
    return exercise.current_max
      ? `На раз ${formatWeight(exercise.current_max.max_weight)} кг.`
      : SLOT_LOAD_HINTS.percent;
  }
  return SLOT_LOAD_HINTS[load.type];
}

/** Commit only a finished draft. «8-1» is the start of «8-12», not 8 reps. */
export function repsDraftToCommit(
  raw: string,
): { reps: number; reps_to: number | null } | null {
  const parsed = parseRepsRange(raw);
  if (!parsed) {
    return null;
  }
  const normalized = raw.trim().replace(/\s+/g, "").replace(/[-—]/g, "–");
  if (normalized !== formatRepsRange(parsed.reps, parsed.reps_to)) {
    return null;
  }
  return parsed;
}

/** «12.» and «12,» are still being typed. */
export function numericDraftSettled(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed === "" || trimmed === "-" || trimmed === "+") {
    return false;
  }
  return !/[.,]$/.test(trimmed);
}

export function RepsField({
  reps,
  repsTo,
  onCommit,
}: {
  reps: number | null;
  repsTo: number | null;
  onCommit: (reps: number, repsTo: number | null) => void;
}) {
  const external = formatRepsRange(reps, repsTo);
  const [text, setText] = useState(external);
  const focusedRef = useRef(false);
  useEffect(() => {
    if (focusedRef.current) {
      return;
    }
    setText(external);
  }, [external]);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="text-xs text-muted-foreground">раз</span>
      <Input
        aria-label="раз"
        inputMode="numeric"
        enterKeyHint="next"
        value={text}
        placeholder="6–8"
        className="h-11 min-w-0 text-base tabular-nums"
        onKeyDown={handleNumericEnter}
        onFocus={() => {
          focusedRef.current = true;
        }}
        onBlur={() => {
          focusedRef.current = false;
          setText(external);
        }}
        onChange={(event) => {
          const next = event.target.value;
          setText(next);
          const parsed = repsDraftToCommit(next);
          if (parsed) {
            onCommit(parsed.reps, parsed.reps_to);
          }
        }}
      />
    </div>
  );
}

export function NumField({
  label,
  value,
  inputMode,
  allowZero = false,
  allowNegative = false,
  onCommit,
}: {
  label: string;
  value: number | null;
  inputMode: "decimal" | "numeric";
  allowZero?: boolean;
  allowNegative?: boolean;
  onCommit: (value: number | null) => void;
}) {
  const external = value == null ? "" : formatWeight(value);
  const [text, setText] = useState(external);
  const focusedRef = useRef(false);
  useEffect(() => {
    if (focusedRef.current) {
      return;
    }
    setText(external);
  }, [external]);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <Input
        aria-label={label}
        inputMode={inputMode}
        enterKeyHint="next"
        value={text}
        className="h-11 min-w-0 text-base tabular-nums"
        onKeyDown={handleNumericEnter}
        onFocus={() => {
          focusedRef.current = true;
        }}
        onBlur={() => {
          focusedRef.current = false;
          setText(external);
        }}
        onChange={(event) => {
          const next = event.target.value;
          setText(next);
          if (!numericDraftSettled(next)) {
            return;
          }
          const parsed = parseSigned(next, allowNegative);
          if (parsed == null) {
            return;
          }
          if (parsed === 0 && !allowZero) {
            return;
          }
          onCommit(parsed);
        }}
      />
    </div>
  );
}

function parseSigned(raw: string, allowNegative: boolean): number | null {
  const trimmed = raw.trim().replace(/^\+/, "");
  if (trimmed === "" || trimmed === "-") {
    return null;
  }
  const negative = trimmed.startsWith("-") || trimmed.startsWith("−");
  if (negative && !allowNegative) {
    return null;
  }
  const value = parseDecimal(negative ? trimmed.slice(1) : trimmed);
  if (value == null) {
    return null;
  }
  return negative ? -value : value;
}
