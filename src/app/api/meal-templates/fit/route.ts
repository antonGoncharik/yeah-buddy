import { z } from "zod";
import {
  fitMealTemplates,
  TemplateFitUnavailableError,
} from "@/entities/food/index.server";

import { failRoute, jsonOk, parseJsonSchema, whenError } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

const fitSchema = z.object({
  dayType: z.enum(["rest", "training"]).optional(),
});

export const POST = sessionRoute(async (session, request) => {
  const parsed = await parseJsonSchema(request, fitSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const result = await fitMealTemplates(
      session.userId,
      parsed.data.dayType ?? null,
    );
    return jsonOk(result);
  } catch (error) {
    return failRoute(error, [whenError(TemplateFitUnavailableError, 400)]);
  }
});
