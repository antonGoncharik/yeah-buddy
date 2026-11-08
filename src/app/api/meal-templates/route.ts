import { listMealTemplates } from "@/entities/food/index.server";

import { jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(async (session) => {
  const templates = await listMealTemplates(session.userId);
  return jsonOk({ templates });
});
