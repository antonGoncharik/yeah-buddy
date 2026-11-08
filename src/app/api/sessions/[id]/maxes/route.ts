import {
  StartingMaxLockedError,
  sessionMaxesSchema,
  setSessionMaxes,
} from "@/entities/workout/index.server";

import {
  failRoute,
  jsonError,
  jsonOk,
  parseJsonSchema,
  whenError,
  whenMessage,
} from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const POST = sessionRoute(
  async (session, request, context: RouteContext) => {
    const { id } = await context.params;
    const parsed = await parseJsonSchema(request, sessionMaxesSchema);
    if (!parsed.ok) {
      return parsed.response;
    }

    try {
      const detail = await setSessionMaxes(session.userId, id, parsed.data);
      if (!detail) {
        return jsonError("Тренировка не найдена.", 404);
      }

      return jsonOk(detail);
    } catch (error) {
      return failRoute(error, [
        whenError(StartingMaxLockedError, 409),
        whenMessage("Тренировка уже закончена.", 400),
      ]);
    }
  },
);
