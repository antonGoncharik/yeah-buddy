import { z } from "zod";
import { RATION_IDS, RationFoodMissingError } from "@/entities/food";
import { applyRation } from "@/entities/food/index.server";

import { failRoute, jsonOk, parseJsonSchema, whenError } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

const rationApplySchema = z.object({
  id: z.enum(RATION_IDS),
});

export const POST = sessionRoute(async (session, request) => {
  const parsed = await parseJsonSchema(request, rationApplySchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const templates = await applyRation(session.userId, parsed.data.id);
    return jsonOk({ templates });
  } catch (error) {
    return failRoute(error, [whenError(RationFoodMissingError, 400)]);
  }
});
