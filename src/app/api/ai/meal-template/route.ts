import { ReviewError, reviewStatus } from "@/entities/ai";
import { reviewMealTemplatesWithModel } from "@/entities/ai/index.server";

import { trackAiRequest } from "@/entities/growth/analytics/index.server";

import { failRoute, jsonError, jsonOk, rateLimitUser } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const POST = sessionRoute(async (session) => {
  const limited = rateLimitUser(session.userId, "meal-template", 8, 60_000);
  if (limited) {
    return limited;
  }

  try {
    const result = await reviewMealTemplatesWithModel(session.userId);
    await trackAiRequest(session.userId, "assistant", true);
    return jsonOk(result);
  } catch (error) {
    await trackAiRequest(session.userId, "assistant", false);
    return failRoute(error, [
      (err) =>
        err instanceof ReviewError
          ? jsonError(err.message, reviewStatus(err.code), {
              remaining: err.code === "QUOTA" ? 0 : undefined,
            })
          : null,
    ]);
  }
});
