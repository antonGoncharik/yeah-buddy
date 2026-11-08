import { z } from "zod";
import {
  ReviewError,
  rankPlateCatalog,
  reviewStatus,
  toPlateFoodRef,
} from "@/entities/ai";
import {
  analyzeTextMeal,
  normalizeMealLogText,
} from "@/entities/ai/index.server";

import { listFoods } from "@/entities/food/index.server";

import { trackAiRequest } from "@/entities/growth/analytics/index.server";

import {
  failRoute,
  jsonError,
  jsonOk,
  parseJsonSchema,
  rateLimitUser,
} from "@/shared/api";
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

  try {
    const [all, recent] = await Promise.all([
      listFoods(session.userId, "all"),
      listFoods(session.userId, "recent"),
    ]);
    const allRefs = all.map(toPlateFoodRef);
    const catalog = rankPlateCatalog(all, recent).map(toPlateFoodRef);
    const draft = await analyzeTextMeal(
      session.userId,
      catalog,
      parsed.data.text,
      allRefs,
    );
    await trackAiRequest(session.userId, "text", true);
    return jsonOk(draft);
  } catch (error) {
    await trackAiRequest(session.userId, "text", false);
    return failRoute(error, [
      (err) =>
        err instanceof ReviewError
          ? jsonError(
              err.message,
              reviewStatus(err.code),
              err.code === "QUOTA" ? { remaining: 0 } : undefined,
            )
          : null,
    ]);
  }
});
