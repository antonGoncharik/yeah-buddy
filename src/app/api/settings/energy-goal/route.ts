import { z } from "zod";
import {
  applyEnergyGoal,
  dismissEnergyGoal,
} from "@/entities/energy-goal/index.server";

import { trackEvent } from "@/entities/growth/analytics/index.server";

import { failRoute, jsonError, jsonOk, parseJsonSchema } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

const bodySchema = z.object({
  action: z.enum(["apply", "dismiss"]),
  dismissedKcal: z.number().int().min(0).max(20_000).optional(),
});

export const POST = sessionRoute(async (session, request) => {
  const parsed = await parseJsonSchema(request, bodySchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const result =
      parsed.data.action === "apply"
        ? await applyEnergyGoal(session.userId)
        : await dismissEnergyGoal(session.userId, parsed.data.dismissedKcal);
    if (!result) {
      return jsonError("Настройки не нашлись.", 404);
    }
    await trackEvent(
      session.userId,
      parsed.data.action === "apply"
        ? "energy_offer_applied"
        : "energy_offer_dismissed",
    );
    return jsonOk(result);
  } catch (error) {
    return failRoute(error);
  }
});
