import { UNIQUE_VIOLATION } from "@/entities/food/@x/funnel";
import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

import type { FunnelEvent } from "./events";

export type { FunnelEvent } from "./events";
export { FUNNEL_EVENTS, isFunnelEvent } from "./events";

export async function recordFunnelEvent(
  userId: string,
  event: FunnelEvent,
): Promise<void> {
  try {
    const supabase = createSupabaseServerClient();
    const inserted = await supabase.from("funnel_events").insert({
      user_id: userId,
      event,
    });
    if (!inserted.error) {
      return;
    }
    if (
      inserted.error.code === UNIQUE_VIOLATION ||
      isMissingFunnelTable(inserted.error)
    ) {
      return;
    }
    console.error("funnel event failed", event, inserted.error);
  } catch (error) {
    console.error("funnel event failed", event, error);
  }
}

function isMissingFunnelTable(error: {
  code?: string;
  message?: string;
}): boolean {
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    (typeof error.message === "string" &&
      error.message.includes("funnel_events"))
  );
}
