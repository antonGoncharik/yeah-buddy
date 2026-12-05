import { z } from "zod";
import {
  classifyMealItemPatch,
  isDayWritable,
  lumpMealItemSchema,
  writeStateFromDay,
} from "@/entities/day";
import {
  deleteMealItem,
  getDateForMeal,
  getDayByDate,
  getMealItem,
  getUserCalendarToday,
  moveMealItem,
  PastDayLockedError,
  updateLumpMealItem,
  updateMealItemGrams,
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

import { CHECK_FIELDS, NOT_FOUND } from "@/shared/lib/core";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const uuidSchema = z.string().uuid();
const ITEM_SYNCING_MESSAGE = "Запись ещё сохраняется, попробуй через секунду.";

function validateMealItemId(id: string) {
  if (uuidSchema.safeParse(id).success) {
    return null;
  }
  if (id.startsWith("temp:")) {
    return jsonError(ITEM_SYNCING_MESSAGE, 409);
  }
  return jsonError(NOT_FOUND, 404);
}

const patchSchema = z.union([
  z.object({
    mealId: z.string().uuid(),
  }),
  lumpMealItemSchema,
  z.object({
    grams: z.number().finite().positive(),
  }),
]);

export const GET = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { id } = await context.params;
    const invalid = validateMealItemId(id);
    if (invalid) {
      return invalid;
    }

    try {
      const item = await getMealItem(session.userId, id);
      if (!item) {
        return jsonError(NOT_FOUND, 404);
      }

      const date = await getDateForMeal(session.userId, item.meal_id);
      const today = await getUserCalendarToday(session.userId);
      const day =
        date == null ? null : await getDayByDate(session.userId, date);

      return jsonOk({
        item,
        date,
        today,
        writable:
          date != null && isDayWritable(date, today, writeStateFromDay(day)),
      });
    } catch (error) {
      return failRoute(error);
    }
  },
);

export const PATCH = sessionRoute(
  async (session, request, context: RouteContext) => {
    const { id } = await context.params;
    const invalid = validateMealItemId(id);
    if (invalid) {
      return invalid;
    }

    const parsed = await parseJsonSchema(request, patchSchema);
    if (!parsed.ok) {
      return parsed.response;
    }

    try {
      const action = classifyMealItemPatch(parsed.data);
      const item =
        action === "move" && "mealId" in parsed.data
          ? await moveMealItem(session.userId, id, parsed.data.mealId)
          : action === "grams" &&
              "grams" in parsed.data &&
              parsed.data.grams != null
            ? await updateMealItemGrams(session.userId, id, parsed.data.grams)
            : action === "lump" && "name" in parsed.data
              ? await updateLumpMealItem(session.userId, id, parsed.data)
              : null;
      if (!item) {
        return jsonError(CHECK_FIELDS, 400);
      }
      return jsonOk({ item });
    } catch (error) {
      return failRoute(error, [
        whenError(PastDayLockedError, 409),
        whenMessage("Meal item not found", 404, NOT_FOUND),
        whenMessage("Not a lump item", 400, "Это продукт, не строка."),
        whenMessage("Not a catalog item", 400, "Это строка, не продукт."),
        whenMessage(
          "Meal is on another day",
          400,
          "Перенести можно только внутри этого дня.",
        ),
      ]);
    }
  },
);

export const DELETE = sessionRoute(
  async (session, _request, context: RouteContext) => {
    const { id } = await context.params;
    const invalid = validateMealItemId(id);
    if (invalid) {
      return invalid;
    }

    try {
      const deleted = await deleteMealItem(session.userId, id);
      if (!deleted) {
        return jsonError(NOT_FOUND, 404);
      }

      return jsonOk({ ok: true });
    } catch (error) {
      return failRoute(error, [whenError(PastDayLockedError, 409)]);
    }
  },
);
