import { isIsoDate } from "@/entities/day/@x/workout";
import { isRecord, mutateJson } from "@/shared/api";
import { type EaseWeekKind, readEaseWeek } from "./ease-week";
import { phaseEndHint, phaseHoldHint, readPhaseCircle } from "./hints";
import { readTemplate } from "./hub-payload";
import { toNumber } from "./numbers";
import type { PhaseCircleProgress } from "./types/macro";

export type SessionFollowUp = {
  nextName: string | null;
  phaseHint: string | null;
  holdHint: string | null;
  completedSessions: number;
  lastCompletedBefore: string | null;
  phaseCircle: PhaseCircleProgress | null;
  phaseId: string | null;
  easeWeek: EaseWeekKind | null;
  easeSessionId: string | null;
};

export const EMPTY_SESSION_FOLLOW_UP: SessionFollowUp = {
  nextName: null,
  phaseHint: null,
  holdHint: null,
  completedSessions: 0,
  lastCompletedBefore: null,
  phaseCircle: null,
  phaseId: null,
  easeWeek: null,
  easeSessionId: null,
};

export async function loadSessionFollowUp(
  sessionDate: string,
): Promise<SessionFollowUp> {
  try {
    const data = await mutateJson(
      `/api/sessions?date=${encodeURIComponent(sessionDate)}`,
    );
    const nextTemplate = readTemplate(data, "next_template");
    const circle = readPhaseCircle(data);
    return {
      nextName: nextTemplate?.name ?? null,
      phaseHint: circle ? phaseEndHint(circle) : null,
      holdHint: circle ? phaseHoldHint(circle) : null,
      completedSessions: isRecord(data) ? toNumber(data.completed_sessions) : 0,
      lastCompletedBefore:
        isRecord(data) &&
        typeof data.last_completed_before === "string" &&
        isIsoDate(data.last_completed_before)
          ? data.last_completed_before
          : null,
      phaseCircle: circle,
      phaseId:
        isRecord(data) &&
        typeof data.phase_id === "string" &&
        data.phase_id !== ""
          ? data.phase_id
          : null,
      easeWeek: isRecord(data) ? readEaseWeek(data.ease_week) : null,
      easeSessionId:
        isRecord(data) && typeof data.ease_session_id === "string"
          ? data.ease_session_id
          : null,
    };
  } catch {
    return EMPTY_SESSION_FOLLOW_UP;
  }
}
