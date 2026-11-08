import { z } from "zod";
import { CLIENT_PRODUCT_EVENTS } from "@/entities/growth/analytics";
import { trackEvent } from "@/entities/growth/analytics/index.server";

import { jsonOk, parseJsonSchema, rateLimitUser } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

const bodySchema = z.object({
  event: z.enum(CLIENT_PRODUCT_EVENTS),
  props: z.record(z.string(), z.unknown()).optional(),
});

export const POST = sessionRoute(async (session, request) => {
  const limited = rateLimitUser(session.userId, "events", 60, 60_000);
  if (limited) {
    return limited;
  }

  const parsed = await parseJsonSchema(request, bodySchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  await trackEvent(session.userId, parsed.data.event, parsed.data.props ?? {});

  return jsonOk({ ok: true });
});
