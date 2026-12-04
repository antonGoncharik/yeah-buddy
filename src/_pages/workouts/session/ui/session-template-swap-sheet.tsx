"use client";

import type { WorkoutSession } from "@/entities/workout";
import { Button } from "@/shared/ui/button";
import { SheetFrame } from "@/shared/ui/sheet-frame";
import { useSessionTemplateSwap } from "./use-session-template-swap";

export function SessionTemplateSwapSheet({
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
  const { saving, error, dismiss, saveToTemplate } = useSessionTemplateSwap({
    session,
    offer,
    onClose,
  });

  return (
    <SheetFrame title="Замена в программе" onCancel={dismiss}>
      <p className="text-sm leading-snug">Сегодня стоит {offer.name}.</p>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-10 text-sm"
          disabled={saving}
          onClick={dismiss}
        >
          Только сегодня
        </Button>
        <Button
          type="button"
          className="h-10 text-sm"
          disabled={saving}
          onClick={() => void saveToTemplate()}
        >
          {saving ? "Сохраняю…" : "И в шаблоне"}
        </Button>
      </div>
    </SheetFrame>
  );
}
