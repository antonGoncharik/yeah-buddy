import { z } from "zod";
import { parseBodyWeight, parseWaist } from "@/entities/day";
import {
  PastDayLockedError,
  setBodyWeight,
  setDayType,
  setWaist,
} from "@/entities/day/index.server";

import {
  failRoute,
  jsonError,
  jsonOk,
  parseJsonSchema,
  whenError,
  whenMessage,
} from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

import { CHECK_FIELDS } from "@/shared/lib/core";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const bodySchema = z
  .object({
    dayType: z.enum(["rest", "training"]).optional(),
    replaceMeals: z.boolean().optional(),
    bodyWeight: z.number().finite().nullable().optional(),
    waistCm: z.number().finite().nullable().optional(),
  })
  .refine(
    (data) =>
      data.dayType !== undefined ||
      data.bodyWeight !== undefined ||
      data.waistCm !== undefined,
  );

export const PATCH = sessionRoute(
  async (session, request, context: RouteContext) => {
    const { id } = await context.params;

    const parsed = await parseJsonSchema(request, bodySchema, (data) => {
      if (data.bodyWeight != null && parseBodyWeight(data.bodyWeight) == null) {
        return false;
      }
      if (data.waistCm != null && parseWaist(data.waistCm) == null) {
        return false;
      }
      return true;
    });
    if (!parsed.ok) {
      return parsed.response;
    }

    try {
      let day = null;
      if (parsed.data.dayType !== undefined) {
        day = await setDayType(session.userId, id, parsed.data.dayType, {
          replaceMeals: parsed.data.replaceMeals,
        });
      }
      if (parsed.data.bodyWeight !== undefined) {
        day = await setBodyWeight(session.userId, id, parsed.data.bodyWeight);
      }
      if (parsed.data.waistCm !== undefined) {
        day = await setWaist(session.userId, id, parsed.data.waistCm);
      }
      if (!day) {
        return jsonError(CHECK_FIELDS, 400);
      }
      return jsonOk({ day });
    } catch (error) {
      return failRoute(error, [
        whenError(PastDayLockedError, 409),
        whenMessage("Day not found", 404, "День не найден."),
        whenMessage(CHECK_FIELDS, 400),
      ]);
    }
  },
);
