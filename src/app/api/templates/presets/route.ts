import { z } from "zod";
import { recordFunnelEvent } from "@/entities/funnel/index.server";

import { syncTrainingCarbsToProgram } from "@/entities/nutrition/index.server";

import { isProgramPresetId } from "@/entities/workout";
import {
  applyProgramPreset,
  ProgramNotOfferedError,
} from "@/entities/workout/index.server";

import {
  failRoute,
  jsonError,
  jsonOk,
  parseJsonSchema,
  whenError,
} from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

import { CHECK_FIELDS } from "@/shared/lib/core";

const bodySchema = z.object({
  preset: z.string(),
  fromStart: z.boolean().optional(),
});

export const POST = sessionRoute(async (session, request) => {
  const parsed = await parseJsonSchema(request, bodySchema, (data) =>
    isProgramPresetId(data.preset),
  );
  if (!parsed.ok) {
    return parsed.response;
  }

  if (!isProgramPresetId(parsed.data.preset)) {
    return jsonError(CHECK_FIELDS, 400);
  }

  try {
    const templates = await applyProgramPreset(
      session.userId,
      parsed.data.preset,
    );
    await syncTrainingCarbsToProgram(session.userId, parsed.data.preset);
    if (parsed.data.fromStart) {
      await recordFunnelEvent(session.userId, "program_start");
    }
    return jsonOk({ templates });
  } catch (error) {
    return failRoute(error, [whenError(ProgramNotOfferedError, 403)]);
  }
});
