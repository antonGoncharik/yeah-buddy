"use client";

import { sessionDoneHeadline } from "@/entities/nutrition";
import type { SessionFeel } from "@/entities/workout";
import { BARBELL_VIEWBOX, BarbellMark, Doodle } from "@/shared/ui/doodles";

export function SessionCompletedPanelHeader({
  feel,
  easyPointer,
  barbellPointer,
  extraPlate,
}: {
  feel: SessionFeel | null;
  easyPointer: Record<string, (() => void) | undefined>;
  barbellPointer: Record<string, (() => void) | undefined>;
  extraPlate: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2
        className="select-none text-xl font-semibold tracking-tight"
        {...easyPointer}
      >
        {sessionDoneHeadline(feel)}
      </h2>
      <button
        type="button"
        className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-primary transition-transform active:scale-92"
        aria-label="Штанга"
        {...barbellPointer}
      >
        <Doodle className="h-4.5 w-auto" viewBox={BARBELL_VIEWBOX}>
          <BarbellMark extra={extraPlate} />
        </Doodle>
      </button>
    </div>
  );
}
