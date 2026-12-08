import { z } from "zod";
import {
  analyzeTextMeal,
  normalizeMealLogText,
} from "@/entities/ai/index.server";
import {
  loadRankedPlateCatalog,
  runTrackedAi,
} from "@/features/ai/index.server";
import { jsonError, parseJsonSchema, rateLimitUser } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";
import { AI_TEXT_MEAL_EMPTY } from "@/shared/lib/core";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 90;

const bodySchema = z.object({
  text: z.string(),
});

export const POST = sessionRoute(async (session, request) => {
  const limited = rateLimitUser(session.userId, "ai", 5, 60_000);
  if (limited) {
    return limited;
  }

  const parsed = await parseJsonSchema(request, bodySchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  if (!normalizeMealLogText(parsed.data.text)) {
    return jsonError(AI_TEXT_MEAL_EMPTY, 400);
  }

  return runTrackedAi(session.userId, "text", async () => {
    const { allRefs, catalog } = await loadRankedPlateCatalog(session.userId);
    return analyzeTextMeal(session.userId, catalog, parsed.data.text, allRefs);
  });
});
