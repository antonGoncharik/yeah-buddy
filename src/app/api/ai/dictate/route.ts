import {
  ReviewError,
  rankPlateCatalog,
  readDictateAudioPart,
  reviewStatus,
  toPlateFoodRef,
} from "@/entities/ai";
import { analyzeDictate } from "@/entities/ai/index.server";

import { listFoods } from "@/entities/food/index.server";

import { trackAiRequest } from "@/entities/growth/analytics/index.server";

import { failRoute, jsonError, jsonOk, rateLimitUser } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 90;

export const POST = sessionRoute(async (session, request) => {
  const limited = rateLimitUser(session.userId, "ai", 5, 60_000);
  if (limited) {
    return limited;
  }

  const audio = await readDictateAudioPart(request);
  if (!audio.ok) {
    return jsonError(audio.error, 400);
  }

  try {
    const [all, recent] = await Promise.all([
      listFoods(session.userId, "all"),
      listFoods(session.userId, "recent"),
    ]);
    const allRefs = all.map(toPlateFoodRef);
    const catalog = rankPlateCatalog(all, recent).map(toPlateFoodRef);
    const draft = await analyzeDictate(session.userId, catalog, audio, allRefs);
    await trackAiRequest(session.userId, "dictate", true);
    return jsonOk(draft);
  } catch (error) {
    await trackAiRequest(session.userId, "dictate", false);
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
