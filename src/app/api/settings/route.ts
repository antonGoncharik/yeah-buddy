import { UnsafeGoalError } from "@/entities/nutrition";
import {
  getUserSettings,
  settingsInputSchema,
} from "@/entities/user/index.server";
import { applySettingsPatch } from "@/features/settings/index.server";
import {
  failRoute,
  jsonError,
  jsonOk,
  parseJsonSchema,
  whenError,
} from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(async (session) => {
  const settings = await getUserSettings(session.userId);
  if (!settings) {
    return jsonError("Настройки не нашлись.", 404);
  }

  return jsonOk({ settings });
});

export const PATCH = sessionRoute(async (session, request) => {
  const parsed = await parseJsonSchema(request, settingsInputSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const settings = await applySettingsPatch(session.userId, parsed.data);
    return jsonOk({ settings });
  } catch (error) {
    return failRoute(error, [whenError(UnsafeGoalError, 400)]);
  }
});
