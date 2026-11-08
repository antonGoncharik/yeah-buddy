import { ensureSessionPlan } from "./session-plan";
import { withSessionRaiseOffers } from "./session-raise-store";
import { loadSessionDetail } from "./session-work-load";
import { getSession } from "./sessions";
import type { SessionDetail } from "./types/session";

export async function getSessionDetail(
  userId: string,
  sessionId: string,
): Promise<SessionDetail | null> {
  const session = await getSession(userId, sessionId);
  if (!session) {
    return null;
  }

  await ensureSessionPlan(userId, session);
  return withSessionRaiseOffers(
    userId,
    await loadSessionDetail(userId, session),
  );
}
