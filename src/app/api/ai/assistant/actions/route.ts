import {
  AssistantActionError,
  applyAssistantAction,
  assistantActionSchema,
} from "@/entities/ai/index.server";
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

export const POST = sessionRoute(async (session, request) => {
  const limited = rateLimitUser(session.userId, "assistant-action", 30, 60_000);
  if (limited) {
    return limited;
  }

  const parsed = await parseJsonSchema(request, assistantActionSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const result = await applyAssistantAction(session.userId, parsed.data);
    return jsonOk(result);
  } catch (error) {
    if (error instanceof AssistantActionError) {
      return jsonError(error.message, error.status);
    }
    return failRoute(error);
  }
});
