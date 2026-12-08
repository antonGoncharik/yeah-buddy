"use client";

import { useEffect, useRef, useState } from "react";
import type { ExerciseWithMax } from "@/entities/workout";
import {
  formatExerciseTrackDraft,
  parseDecimal,
  trackCurrentWeight,
} from "@/entities/workout";
import { putJson } from "@/shared/api";
import { LOAD_FAILED } from "@/shared/lib/core";
import { sanitizeDecimalDraft } from "@/shared/lib/form";
import { Input } from "@/shared/ui/input";
import { EXERCISE_LOAD_INPUT_CLASS } from "@/widgets/workout";

export function SlotPlanTrackWorkingField({
  exercise,
}: {
  exercise: ExerciseWithMax;
}) {
  const current = exercise.track ? trackCurrentWeight(exercise.track) : null;
  const [text, setText] = useState(formatExerciseTrackDraft(exercise.track));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const focusedRef = useRef(false);

  useEffect(() => {
    if (focusedRef.current) {
      return;
    }
    setText(formatExerciseTrackDraft(exercise.track));
  }, [exercise.track]);

  async function commit() {
    const parsed = parseDecimal(text);
    if (parsed == null || parsed <= 0) {
      if (text.trim() === "" && current != null) {
        setText(formatExerciseTrackDraft(exercise.track));
      }
      return;
    }
    if (current != null && parsed === current) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await putJson(`/api/exercises/${exercise.id}/track`, { weight: parsed });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
      setText(formatExerciseTrackDraft(exercise.track));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">На штанге, кг</span>
      <Input
        aria-label="На штанге, кг"
        inputMode="decimal"
        enterKeyHint="done"
        disabled={busy}
        value={text}
        className={EXERCISE_LOAD_INPUT_CLASS}
        onFocus={() => {
          focusedRef.current = true;
        }}
        onChange={(event) => setText(sanitizeDecimalDraft(event.target.value))}
        onBlur={() => {
          focusedRef.current = false;
          void commit();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            void commit();
            event.currentTarget.blur();
          }
        }}
      />
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      <p className="text-sm leading-snug text-muted-foreground">
        От этого веса считаются подходы с типом «Кг».
      </p>
    </div>
  );
}
