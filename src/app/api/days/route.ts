import { z } from "zod";
import { isIsoDate } from "@/entities/day";
import {
  createDayFromTemplate,
  DayConflictError,
  getUserCalendarToday,
  PastDayLockedError,
} from "@/entities/day/index.server";
import { loadDiaryDay } from "@/features/diary/index.server";
import {
  failRoute,
  jsonError,
  jsonOk,
  parseJsonSchema,
  whenError,
} from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";
import { CHECK_FIELDS } from "@/shared/lib/core";

const createSchema = z.object({
  date: z.string().optional(),
  dayType: z.enum(["rest", "training"]),
});

export const GET = sessionRoute(async (session, request) => {
  const date = new URL(request.url).searchParams.get("date") ?? "";
  if (!isIsoDate(date)) {
    return jsonError(CHECK_FIELDS, 400);
  }

  try {
    return jsonOk(await loadDiaryDay(session.userId, date));
  } catch (error) {
    return failRoute(error);
  }
});

export const POST = sessionRoute(async (session, request) => {
  const parsed = await parseJsonSchema(
    request,
    createSchema,
    (data) => data.date == null || isIsoDate(data.date),
  );
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const today = await getUserCalendarToday(session.userId);
    const date =
      parsed.data.date && isIsoDate(parsed.data.date)
        ? parsed.data.date
        : today;
    const day = await createDayFromTemplate(
      session.userId,
      date,
      parsed.data.dayType,
    );
    return jsonOk({ day });
  } catch (error) {
    return failRoute(error, [
      whenError(PastDayLockedError, 409),
      (err) =>
        err instanceof DayConflictError
          ? jsonError(err.message, 409, { code: err.code })
          : null,
    ]);
  }
});
