import { z } from "zod";
import { ReviewError, reviewStatus } from "@/entities/ai";
import {
  createReview,
  getReviewSnapshot,
  parseReviewRange,
} from "@/entities/ai/index.server";

import { trackAiRequest } from "@/entities/growth/analytics/index.server";

import {
  failRoute,
  jsonError,
  jsonOk,
  parseJsonSchema,
  rateLimitUser,
} from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

import { CHECK_FIELDS } from "@/shared/lib/core";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 90;

const bodySchema = z.object({
  days: z.union([z.literal(14), z.literal(30), z.literal(90)]),
});

export const GET = sessionRoute(async (session, request) => {
  const days = parseReviewRange(
    new URL(request.url).searchParams.get("days") ?? "14",
  );
  if (!days) {
    return jsonError(CHECK_FIELDS, 400);
  }

  try {
    const snapshot = await getReviewSnapshot(session.userId, days);
    return jsonOk(snapshot);
  } catch (error) {
    return failRoute(error);
  }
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

  try {
    const snapshot = await createReview(session.userId, parsed.data.days);
    await trackAiRequest(session.userId, "review", true);
    return jsonOk(snapshot);
  } catch (error) {
    await trackAiRequest(session.userId, "review", false);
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
