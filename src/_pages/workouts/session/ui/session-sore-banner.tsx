"use client";

import { useState } from "react";
import { formatIsoDate } from "@/entities/day";
import type { MuscleId } from "@/entities/workout";
import { soreSpotLabel } from "@/entities/workout";
import { Button } from "@/shared/ui/button";
import { sessionPlanChipClass } from "./session-plan-chip";
import { SessionSoreSpotPicker } from "./session-sore-spot-picker";
import { useSessionSoreMarks } from "./use-session-sore-marks";

export function SessionSoreBanner({
  sessionId,
  disabled,
  onEase,
}: {
  sessionId: string;
  disabled: boolean;
  onEase: (muscles: MuscleId[]) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const sore = useSessionSoreMarks(sessionId);

  return (
    <>
      <button
        type="button"
        className={sessionPlanChipClass}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        {sore.active.length > 0
          ? `${sore.active.map((mark) => soreSpotLabel(mark.id)).join(", ")} побаливает до ${formatIsoDate(sore.active[0].until, "d MMM")}`
          : "Что-то болит"}
      </button>
      {open ? (
        <div className="basis-full">
          <SessionSoreSpotPicker active={sore.active} onToggle={sore.toggle} />
        </div>
      ) : null}
      {sore.active.length > 0 && !sore.eased ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 basis-full"
          disabled={disabled || sore.busy}
          onClick={() => void sore.easeWorkout(onEase)}
        >
          Облегчить эту тренировку на 15%
        </Button>
      ) : null}
    </>
  );
}
