"use client";

import { plateRemainingLine } from "@/entities/ai";
import { PLATE_IDLE_LINE } from "@/entities/nutrition";
import {
  AI_PLATE_EMPTY,
  AI_PLATE_OFF,
  AI_PLATE_QUOTA,
} from "@/shared/lib/core";

export function PlateStatusCopy({
  idle,
  unavailable,
  exhausted,
  empty,
  remaining,
}: {
  idle: boolean;
  unavailable: boolean;
  exhausted: boolean;
  empty: boolean;
  remaining: number | null;
}) {
  if (unavailable) {
    return <p className="text-base text-muted-foreground">{AI_PLATE_OFF}</p>;
  }
  if (exhausted) {
    return <p className="text-base text-muted-foreground">{AI_PLATE_QUOTA}</p>;
  }

  const quotaLine = remaining == null ? null : plateRemainingLine(remaining);

  return (
    <>
      {idle ? (
        <div className="surface-inset flex flex-col gap-1 px-4 py-3.5">
          <p className="text-[0.9375rem] leading-relaxed text-foreground/90">
            {PLATE_IDLE_LINE}
          </p>
          {quotaLine ? (
            <p className="font-num text-xs text-muted-foreground">
              {quotaLine}
            </p>
          ) : null}
        </div>
      ) : null}
      {empty ? (
        <p className="text-base text-muted-foreground">{AI_PLATE_EMPTY}</p>
      ) : null}
      {!idle && quotaLine ? (
        <p className="font-num text-xs text-muted-foreground">{quotaLine}</p>
      ) : null}
    </>
  );
}
