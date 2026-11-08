import { postJson } from "@/shared/api";
import type { ClientProductEvent } from "./events";

export async function trackClientEvent(
  event: ClientProductEvent,
  props: Record<string, string | number | boolean | null> = {},
): Promise<void> {
  try {
    await postJson("/api/events", { event, props });
  } catch {
    // analytics must not break UX
  }
}
