import { removeSessionExercise } from "@/entities/workout/index.server";

import { failRoute, jsonError, jsonOk, whenMessage } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ id: string; exerciseId: string }>;
};

export const DELETE = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { id, exerciseId } = await context.params;

    try {
      const detail = await removeSessionExercise(
        session.userId,
        id,
        exerciseId,
      );
      if (!detail) {
        return jsonError("Тренировка не найдена.", 404);
      }

      return jsonOk(detail);
    } catch (error) {
      return failRoute(error, [
        whenMessage("Упражнение не найдено в тренировке.", 400),
        whenMessage("Нельзя убрать упражнение с выполненными подходами.", 400),
      ]);
    }
  },
);
