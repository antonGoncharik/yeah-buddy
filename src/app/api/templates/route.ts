import {
  createTemplate,
  ensureWorkoutSettings,
  listTemplates,
  rotationPatchSchema,
  saveRotation,
  templateWriteSchema,
} from "@/entities/workout/index.server";

import { failRoute, jsonOk, parseJsonSchema } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(async (session) => {
  await ensureWorkoutSettings(session.userId);
  const templates = await listTemplates(session.userId);
  return jsonOk({ templates });
});

export const POST = sessionRoute(async (session, request) => {
  const parsed = await parseJsonSchema(request, templateWriteSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const template = await createTemplate(session.userId, parsed.data);
    return jsonOk({ template });
  } catch (error) {
    return failRoute(error);
  }
});

export const PATCH = sessionRoute(async (session, request) => {
  const parsed = await parseJsonSchema(request, rotationPatchSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const templates = await saveRotation(session.userId, parsed.data);
    return jsonOk({ templates });
  } catch (error) {
    return failRoute(error);
  }
});
