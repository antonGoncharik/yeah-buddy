import { z } from "zod";
import {
  ASSISTANT_ANSWER_MAX,
  ASSISTANT_HISTORY_TURNS,
  ASSISTANT_MESSAGE_MAX,
  ReviewError,
  reviewStatus,
} from "@/entities/ai";
import { runAssistant } from "@/entities/ai/index.server";

import { trackAiRequest } from "@/entities/growth/analytics/index.server";

import {
  failRoute,
  jsonError,
  jsonOk,
  parseJsonSchema,
  rateLimitUser,
} from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 90;

const turnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  text: z.string().trim().min(1).max(ASSISTANT_ANSWER_MAX),
});

const bodySchema = z.object({
  message: z.string().trim().min(2).max(ASSISTANT_MESSAGE_MAX),
  history: z.array(turnSchema).max(ASSISTANT_HISTORY_TURNS).optional(),
});

export const POST = sessionRoute(async (session, request) => {
  const limited = rateLimitUser(session.userId, "assistant", 20, 60_000);
  if (limited) {
    return limited;
  }

  const parsed = await parseJsonSchema(request, bodySchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const result = await runAssistant(
      session.userId,
      parsed.data.message,
      parsed.data.history ?? [],
    );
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
