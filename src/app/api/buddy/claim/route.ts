import { z } from "zod";
import {
  BuddyNotFoundError,
  BuddyOwnError,
  BuddyTakenError,
  readBuddyToken,
} from "@/entities/buddy";
import { trackEvent } from "@/entities/growth/analytics/index.server";

import { claimBuddyGrant } from "@/features/buddy/index.server";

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
    (data) => readBuddyToken(data.token) != null,
  );
  if (!parsed.ok) {
    return parsed.response;
  }

  const token = readBuddyToken(parsed.data.token);
  if (!token) {
    return failRoute(new BuddyNotFoundError(), [
      whenError(BuddyNotFoundError, 404),
    ]);
  }

  try {
    const grant = await claimBuddyGrant(session.userId, token);
    await trackEvent(session.userId, "buddy_claim");
    return jsonOk(grant);
  } catch (error) {
    return failRoute(error, [
      whenError(BuddyNotFoundError, 404),
      whenError(BuddyOwnError, 409),
      whenError(BuddyTakenError, 409),
    ]);
  }
});
