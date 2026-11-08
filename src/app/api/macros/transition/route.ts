import {
  confirmTransition,
  confirmTransitionSchema,
  previewTransition,
  rebuildTodaysPlannedSession,
} from "@/entities/workout/index.server";

import { failRoute, jsonOk, parseJsonSchema, whenMessage } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(
  async (session) => {
    const preview = await previewTransition(session.userId);
    return jsonOk({ preview });
  },
  [whenMessage("Нет текущего этапа.", 409)],
);

export const POST = sessionRoute(async (session, request) => {
  const parsed = await parseJsonSchema(request, confirmTransitionSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const state = await confirmTransition(session.userId, parsed.data);
    await rebuildTodaysPlannedSession(session.userId);
    return jsonOk(state);
  } catch (error) {
    return failRoute(error, [
      whenMessage("Нет текущего этапа.", 409),
      whenMessage("Нет текущего цикла.", 409),
      whenMessage("Новый цикл начинается после последнего этапа.", 409),
      whenMessage("Сначала упражнения.", 409),
    ]);
  }
});
