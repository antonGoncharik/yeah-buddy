import {
  comebackLine,
  firstPhaseLine,
  sessionMilestoneLine,
} from "@/entities/nutrition/@x/workout";
import { type JoyLift, sessionJoyMoment } from "@/entities/share/@x/workout";
import type { SessionBeat } from "./beats";
import type { SessionFeel } from "./types/core";
import type { PhaseCircleProgress } from "./types/macro";
import type { SessionMaxRaiseOffer } from "./types/session";

export function buildSessionCompletedCopy({
  feel,
  completedSessions,
  lastCompletedBefore,
  sessionDate,
  phaseCircle,
  beat,
  workLift,
  raiseOffers,
}: {
  feel: SessionFeel | null;
  completedSessions: number;
  lastCompletedBefore: string | null;
  sessionDate: string;
  phaseCircle: PhaseCircleProgress | null;
  beat: SessionBeat | null;
  workLift: JoyLift | null;
  raiseOffers: SessionMaxRaiseOffer[];
}) {
  const canRaise = raiseOffers.length > 0;
  const milestone = sessionMilestoneLine(completedSessions);
  const record = beat?.kind === "record" ? beat : null;
  const joy = sessionJoyMoment({
    feel,
    completedSessions,
    workKg: workLift?.kg ?? null,
    record,
  });
  const shareLift =
    joy?.kind === "record" && record
      ? { name: record.name, kg: record.kg }
      : workLift;
  const phase = firstPhaseLine(phaseCircle);
  const comeback = milestone
    ? null
    : comebackLine(sessionDate, lastCompletedBefore);

  return {
    canRaise,
    milestone,
    record,
    joy,
    shareLift,
    phase,
    comeback,
    beatLine: beat?.line ?? null,
  };
}
