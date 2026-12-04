"use client";

import { ArrowLeftRight } from "lucide-react";
import { useState } from "react";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { SessionSwapSheetContent } from "./session-swap-sheet-content";
import { useSessionSwapSheet } from "./use-session-swap-sheet";

export function SessionSwapSheet({
  sessionId,
  sessionExerciseId,
  fromExerciseId,
  templateId,
  disabled,
  open: controlledOpen,
  onOpenChange,
  hideTrigger = false,
  onSwap,
  onOfferTemplate,
}: {
  sessionId: string;
  sessionExerciseId: string;
  fromExerciseId: string;
  templateId: string | null;
  disabled: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
  onSwap: (sessionExerciseId: string, exerciseId: string) => Promise<boolean>;
  onOfferTemplate?: (offer: {
    fromExerciseId: string;
    exerciseId: string;
    name: string;
  }) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };

  const sheet = useSessionSwapSheet({
    open,
    sessionId,
    sessionExerciseId,
    fromExerciseId,
    templateId,
    onSwap,
    onOfferTemplate,
    onClose: () => setOpen(false),
  });

  return (
    <>
      {!hideTrigger ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-touch"
          className="shrink-0"
          disabled={disabled}
          aria-label="Чем заменить"
          onClick={() => {
            haptic("tap");
            setOpen(true);
          }}
        >
          <ArrowLeftRight className="size-4" aria-hidden />
        </Button>
      ) : null}
      {open ? (
        <SessionSwapSheetContent
          muscle={sheet.muscle}
          muscleId={sheet.muscleId}
          options={sheet.options}
          loading={sheet.loading}
          error={sheet.error}
          pendingId={sheet.pendingId}
          onCancel={() => setOpen(false)}
          onPick={(exerciseId, name) => void sheet.pick(exerciseId, name)}
        />
      ) : null}
    </>
  );
}
