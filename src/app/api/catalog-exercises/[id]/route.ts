import { getCatalogExercise } from "@/entities/workout/index.server";

import { failRoute, jsonError, jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export const GET = sessionRoute(
  async (_session, _request, context: RouteContext) => {
    const { id } = await context.params;

    try {
      const exercise = await getCatalogExercise(id);
      if (!exercise) {
        return jsonError("Упражнение не найдено в каталоге.", 404);
      }

      return jsonOk({ exercise });
    } catch (error) {
      return failRoute(error);
    }
  },
);
