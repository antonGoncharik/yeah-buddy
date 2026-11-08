import { z } from "zod";
import { isIsoDate } from "@/entities/day";
import {
  copyYesterday,
  DayConflictError,
  PastDayLockedError,
  YesterdayMissingError,
} from "@/entities/day/index.server";

import {
  failRoute,
  jsonError,
  jsonOk,
  parseJsonSchema,
  whenError,
} from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

const bodySchema = z.object({
  date: z.string(),
  replace: z.boolean().optional(),
});

export const POST = sessionRoute(async (session, request) => {
  const parsed = await parseJsonSchema(request, bodySchema, (data) =>
    isIsoDate(data.date),
  );
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const day = await copyYesterday(
      session.userId,
      parsed.data.date,
      parsed.data.replace ?? false,
    );
    return jsonOk({ day });
  } catch (error) {
    return failRoute(error, [
      whenError(PastDayLockedError, 409),
      whenError(YesterdayMissingError, 404),
      (err) =>
        err instanceof DayConflictError
          ? jsonError(err.message, 409, { code: err.code })
          : null,
    ]);
  }
});
