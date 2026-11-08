import { isRecord, peekJson, writeJson } from "@/shared/api";
import { sessionDateUrl, sessionDetailUrl } from "./session-urls";
import type { SessionDetail } from "./types/session";

export function writeSessionDetailCache(
  sessionId: string,
  detail: SessionDetail,
): void {
  writeJson(sessionDetailUrl(sessionId), detail);
}

export function writeCompletedSessionCaches(
  sessionId: string,
  detail: SessionDetail,
): void {
  writeSessionDetailCache(sessionId, detail);
  const hubUrl = sessionDateUrl(detail.session.session_date);
  const current = peekJson(hubUrl);
  writeJson(
    hubUrl,
    isRecord(current)
      ? { ...current, session: detail.session }
      : { session: detail.session },
  );
}
