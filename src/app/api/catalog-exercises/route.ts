import { searchCatalogExercises } from "@/entities/workout/index.server";

import { failRoute, jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(async (_session, request) => {
  const query = new URL(request.url).searchParams.get("q") ?? "";

  try {
    const exercises = await searchCatalogExercises(query);
    return jsonOk({ exercises });
  } catch (error) {
    return failRoute(error);
  }
});
