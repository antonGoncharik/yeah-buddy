import { z } from "zod";
import {
  createReview,
  getReviewSnapshot,
  parseReviewRange,
} from "@/entities/ai/index.server";
import { runTrackedAi } from "@/features/ai/index.server";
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
  days: z.union([z.literal(14), z.literal(30), z.literal(90), z.literal(180)]),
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

  return runTrackedAi(session.userId, "review", () =>
    createReview(session.userId, parsed.data.days),
  );
});
