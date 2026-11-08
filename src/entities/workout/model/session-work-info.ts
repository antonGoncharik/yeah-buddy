import {
  firstWorkPlanScore,
  formatReviewWork,
  formatWorkSummary,
  sessionCloseKind,
} from "./session-format";
import { loadWorkBySession } from "./session-log-load";
import type { SessionCloseKind, WorkoutSession } from "./types/session";

export interface SessionWorkInfo {
  summary: string | null;
  plan_hit: number;
  plan_total: number;
  close_kind: SessionCloseKind;
}

export async function listSessionWorkInfo(
  userId: string,
  sessions: WorkoutSession[],
  summaryLimit = 3,
  rich = false,
): Promise<Map<string, SessionWorkInfo>> {
  const gymIds = sessions.map((session) => session.id);
  const info = new Map<string, SessionWorkInfo>();
  if (gymIds.length === 0) {
    return info;
  }

  const grouped = await loadWorkBySession(userId, gymIds);
  for (const [sessionId, exercises] of grouped) {
    let plan_hit = 0;
    let plan_total = 0;
    for (const item of exercises) {
      const score = firstWorkPlanScore(item.sets);
      plan_hit += score.hit;
      plan_total += score.total;
    }
    info.set(sessionId, {
      summary: rich
        ? formatReviewWork(exercises, summaryLimit)
        : formatWorkSummary(exercises, summaryLimit),
      plan_hit,
      plan_total,
      close_kind: sessionCloseKind(exercises),
    });
  }

  return info;
}
