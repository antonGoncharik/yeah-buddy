"use client";

import { useState } from "react";
import type { WorkoutSession } from "@/entities/workout";
import { rememberTemplateSwap } from "@/entities/workout";
import { postJson } from "@/shared/api";
import { LOAD_FAILED } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";

export function useSessionTemplateSwap({
  session,
  offer,
  onClose,
}: {
  session: WorkoutSession;
  offer: {
    fromExerciseId: string;
    exerciseId: string;
    name: string;
  };
  onClose: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function dismiss() {
    if (!saving) {
      onClose();
      setError(null);
    }
  }

  async function saveToTemplate() {
    setSaving(true);
    setError(null);
    try {
      await postJson(`/api/sessions/${session.id}/template-swap`, {
        fromExerciseId: offer.fromExerciseId,
        exerciseId: offer.exerciseId,
      });
      if (session.template_id) {
        rememberTemplateSwap({
          templateId: session.template_id,
          date: session.session_date,
          fromExerciseId: offer.fromExerciseId,
          exerciseId: offer.exerciseId,
        });
      }
      haptic("commit");
      onClose();
    } catch (caught) {
      haptic("error");
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setSaving(false);
    }
  }

  return { saving, error, dismiss, saveToTemplate };
}
