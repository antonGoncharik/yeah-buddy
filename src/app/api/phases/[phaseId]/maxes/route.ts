import {
  phaseMaxInputSchema,
  rebuildTodaysPlannedSession,
  setPhaseMax,
} from "@/entities/workout/index.server";

import { failRoute, jsonOk, parseJsonSchema, whenMessage } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ phaseId: string }>;
};

export const POST = sessionRoute(
  async (session, request, context: RouteContext) => {
    const { phaseId } = await context.params;

    const parsed = await parseJsonSchema(request, phaseMaxInputSchema);
    if (!parsed.ok) {
      return parsed.response;
    }

    try {
      const phaseMax = await setPhaseMax(session.userId, phaseId, parsed.data);
      await rebuildTodaysPlannedSession(session.userId);
      return jsonOk({ phase_max: phaseMax });
    } catch (error) {
      return failRoute(error, [
        whenMessage("Этап не найден.", 404),
        whenMessage("Упражнение не найдено.", 404),
      ]);
    }
  },
);
