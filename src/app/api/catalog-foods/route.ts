import { searchCatalogFoods } from "@/entities/food/index.server";

import { failRoute, jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(async (session, request) => {
  const query = new URL(request.url).searchParams.get("q") ?? "";

  try {
    const foods = await searchCatalogFoods(session.userId, query);
    return jsonOk({ foods });
  } catch (error) {
    return failRoute(error);
  }
});
