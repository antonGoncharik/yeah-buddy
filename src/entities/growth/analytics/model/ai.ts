import type { AiKind } from "@/entities/ai/@x/growth/analytics";
import { trackEvent } from "./track";

export async function trackAiRequest(
  userId: string,
  kind: AiKind,
  ok: boolean,
  outcome?: "empty" | "error",
): Promise<void> {
  await trackEvent(userId, "ai_request", { kind, ok });
  if (!ok) {
    await trackEvent(userId, outcome === "empty" ? "ai_empty" : "ai_failed", {
      kind,
    });
  }
}
