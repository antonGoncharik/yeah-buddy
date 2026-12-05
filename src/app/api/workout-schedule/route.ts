import { z } from "zod";
import { isIsoDate, shiftIsoDate } from "@/entities/day";
import {
  getDayByDate,
  getUserCalendarToday,
  setDayType,
} from "@/entities/day/index.server";
import {
  deleteScheduleOverride,
  loadProjectedScheduleRange,
  postponeScheduledWorkout,
  resolveScheduledDayPlan,
  saveWorkoutSettings,
  upsertScheduleOverride,
} from "@/entities/workout/index.server";
import { failRoute, jsonError, jsonOk, parseJsonSchema } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";
import { weekStartMonday } from "@/shared/lib/calendar";
import { CHECK_FIELDS } from "@/shared/lib/core";

const scheduleMutationSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("set_weekdays"),
    training_weekdays: z.array(z.number().int().min(1).max(7)).max(7),
  }),
  z.object({
    action: z.literal("set_day"),
    date: z.string(),
    state: z.enum(["training", "rest"]),
    template_id: z.string().uuid().nullable().optional(),
    sync_day_type: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("clear_day"),
    date: z.string(),
  }),
  z.object({
    action: z.literal("postpone"),
    from_date: z.string(),
    to_date: z.string(),
    template_id: z.string().uuid().nullable().optional(),
  }),
]);

export const GET = sessionRoute(async (session, request) => {
  try {
    const today = await getUserCalendarToday(session.userId);
    const params = new URL(request.url).searchParams;
    const startParam = params.get("start");
    const endParam = params.get("end");
    const startDate =
      startParam && isIsoDate(startParam) ? startParam : weekStartMonday(today);
    const endDate =
      endParam && isIsoDate(endParam) ? endParam : shiftIsoDate(startDate, 34);

    if (startDate > endDate) {
      return jsonError(CHECK_FIELDS, 400);
    }

    const schedule = await loadProjectedScheduleRange(session.userId, {
      today,
      startDate,
      endDate,
    });
    return jsonOk({
      today,
      ...schedule,
    });
  } catch (error) {
    return failRoute(error);
  }
});

export const PUT = sessionRoute(async (session, request) => {
  const parsed = await parseJsonSchema(request, scheduleMutationSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const today = await getUserCalendarToday(session.userId);
    const body = parsed.data;

    if (body.action === "set_weekdays") {
      await saveWorkoutSettings(session.userId, {
        training_weekdays: body.training_weekdays,
      });
      const existingToday = await getDayByDate(session.userId, today);
      if (existingToday) {
        const resolved = await resolveScheduledDayPlan(
          session.userId,
          today,
          today,
        );
        if (resolved.managed) {
          await setDayType(
            session.userId,
            existingToday.id,
            resolved.isTraining ? "training" : "rest",
          ).catch(() => null);
        }
      }
    } else if (body.action === "set_day") {
      if (!isIsoDate(body.date)) {
        return jsonError(CHECK_FIELDS, 400);
      }
      await upsertScheduleOverride(session.userId, {
        scheduled_date: body.date,
        state: body.state,
        template_id: body.template_id ?? null,
      });
      if (body.sync_day_type !== false && body.date >= today) {
        const existingDay = await getDayByDate(session.userId, body.date);
        if (existingDay) {
          await setDayType(session.userId, existingDay.id, body.state).catch(
            () => null,
          );
        }
      }
    } else if (body.action === "clear_day") {
      if (!isIsoDate(body.date)) {
        return jsonError(CHECK_FIELDS, 400);
      }
      await deleteScheduleOverride(session.userId, body.date);
      if (body.date >= today) {
        const existingDay = await getDayByDate(session.userId, body.date);
        if (existingDay) {
          const resolved = await resolveScheduledDayPlan(
            session.userId,
            body.date,
            today,
          );
          await setDayType(
            session.userId,
            existingDay.id,
            resolved.isTraining ? "training" : "rest",
          ).catch(() => null);
        }
      }
    } else if (body.action === "postpone") {
      if (!isIsoDate(body.from_date) || !isIsoDate(body.to_date)) {
        return jsonError(CHECK_FIELDS, 400);
      }
      await postponeScheduledWorkout(
        session.userId,
        body.from_date,
        body.to_date,
        body.template_id ?? null,
      );
      if (body.from_date >= today) {
        const fromDay = await getDayByDate(session.userId, body.from_date);
        if (fromDay) {
          await setDayType(session.userId, fromDay.id, "rest").catch(
            () => null,
          );
        }
      }
      if (body.to_date >= today) {
        const toDay = await getDayByDate(session.userId, body.to_date);
        if (toDay) {
          await setDayType(session.userId, toDay.id, "training").catch(
            () => null,
          );
        }
      }
    }

    const startDate = weekStartMonday(today);
    const endDate = shiftIsoDate(startDate, 34);
    const schedule = await loadProjectedScheduleRange(session.userId, {
      today,
      startDate,
      endDate,
    });
    return jsonOk({
      today,
      ...schedule,
    });
  } catch (error) {
    return failRoute(error);
  }
});
