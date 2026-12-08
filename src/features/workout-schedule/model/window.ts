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
import { weekStartMonday } from "@/shared/lib/calendar";

export const scheduleMutationSchema = z.discriminatedUnion("action", [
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

type ScheduleMutation = z.infer<typeof scheduleMutationSchema>;

export async function loadScheduleWindow(
  userId: string,
  startParam: string | null,
  endParam: string | null,
) {
  const today = await getUserCalendarToday(userId);
  const startDate =
    startParam && isIsoDate(startParam) ? startParam : weekStartMonday(today);
  const endDate =
    endParam && isIsoDate(endParam) ? endParam : shiftIsoDate(startDate, 34);

  if (startDate > endDate) {
    return null;
  }

  const schedule = await loadProjectedScheduleRange(userId, {
    today,
    startDate,
    endDate,
  });
  return {
    today,
    ...schedule,
  };
}

/** Applies one schedule edit and returns the same window the route sends back. */
export async function applyScheduleMutation(
  userId: string,
  body: ScheduleMutation,
) {
  const today = await getUserCalendarToday(userId);

  if (body.action === "set_weekdays") {
    await saveWorkoutSettings(userId, {
      training_weekdays: body.training_weekdays,
    });
    const existingToday = await getDayByDate(userId, today);
    if (existingToday) {
      const resolved = await resolveScheduledDayPlan(userId, today, today);
      if (resolved.managed) {
        await setDayType(
          userId,
          existingToday.id,
          resolved.isTraining ? "training" : "rest",
        ).catch(() => null);
      }
    }
  } else if (body.action === "set_day") {
    if (!isIsoDate(body.date)) {
      return null;
    }
    await upsertScheduleOverride(userId, {
      scheduled_date: body.date,
      state: body.state,
      template_id: body.template_id ?? null,
    });
    if (body.sync_day_type !== false && body.date >= today) {
      const existingDay = await getDayByDate(userId, body.date);
      if (existingDay) {
        await setDayType(userId, existingDay.id, body.state).catch(() => null);
      }
    }
  } else if (body.action === "clear_day") {
    if (!isIsoDate(body.date)) {
      return null;
    }
    await deleteScheduleOverride(userId, body.date);
    if (body.date >= today) {
      const existingDay = await getDayByDate(userId, body.date);
      if (existingDay) {
        const resolved = await resolveScheduledDayPlan(
          userId,
          body.date,
          today,
        );
        await setDayType(
          userId,
          existingDay.id,
          resolved.isTraining ? "training" : "rest",
        ).catch(() => null);
      }
    }
  } else if (body.action === "postpone") {
    if (!isIsoDate(body.from_date) || !isIsoDate(body.to_date)) {
      return null;
    }
    await postponeScheduledWorkout(
      userId,
      body.from_date,
      body.to_date,
      body.template_id ?? null,
    );
    if (body.from_date >= today) {
      const fromDay = await getDayByDate(userId, body.from_date);
      if (fromDay) {
        await setDayType(userId, fromDay.id, "rest").catch(() => null);
      }
    }
    if (body.to_date >= today) {
      const toDay = await getDayByDate(userId, body.to_date);
      if (toDay) {
        await setDayType(userId, toDay.id, "training").catch(() => null);
      }
    }
  }

  const startDate = weekStartMonday(today);
  const endDate = shiftIsoDate(startDate, 34);
  const schedule = await loadProjectedScheduleRange(userId, {
    today,
    startDate,
    endDate,
  });
  return {
    today,
    ...schedule,
  };
}
