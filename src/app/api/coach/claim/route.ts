import { z } from "zod";
import {
  CoachNotFoundError,
  CoachOwnError,
  CoachTakenError,
  readCoachToken,
} from "@/entities/coach";
import { trackEvent } from "@/entities/growth/analytics/index.server";

import { claimCoachGrant } from "@/features/coach/index.server";

import {
  failRoute,
  jsonOk,
  parseJsonSchema,
  rateLimitUser,
  whenError,
} from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

const bodySchema = z.object({
  token: z.string().trim().min(1).max(80),
});

export const POST = sessionRoute(async (session, request) => {
  const limited = rateLimitUser(session.userId, "claim", 10, 60_000);
  if (limited) {
    return limited;
  }

  const parsed = await parseJsonSchema(
    request,
    bodySchema,
    (data) => readCoachToken(data.token) != null,
  );
  if (!parsed.ok) {
    return parsed.response;
  }

  const token = readCoachToken(parsed.data.token);
  if (!token) {
    return failRoute(new CoachNotFoundError(), [
      whenError(CoachNotFoundError, 404),
    ]);
  }

  try {
    const grant = await claimCoachGrant(session.userId, token);
    await trackEvent(session.userId, "coach_claim");
    return jsonOk(grant);
  } catch (error) {
    return failRoute(error, [
      whenError(CoachNotFoundError, 404),
      whenError(CoachOwnError, 409),
      whenError(CoachTakenError, 409),
    ]);
  }
});
