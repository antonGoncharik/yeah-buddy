import {
  applyScheduleMutation,
  loadScheduleWindow,
  scheduleMutationSchema,
} from "@/features/workout-schedule/index.server";
import { failRoute, jsonError, jsonOk, parseJsonSchema } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";
import { CHECK_FIELDS } from "@/shared/lib/core";

export const GET = sessionRoute(async (session, request) => {
  try {
    const params = new URL(request.url).searchParams;
    const schedule = await loadScheduleWindow(
      session.userId,
      params.get("start"),
      params.get("end"),
    );
    if (!schedule) {
      return jsonError(CHECK_FIELDS, 400);
    }
    return jsonOk(schedule);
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
    const schedule = await applyScheduleMutation(session.userId, parsed.data);
    if (!schedule) {
      return jsonError(CHECK_FIELDS, 400);
    }
    return jsonOk(schedule);
  } catch (error) {
    return failRoute(error);
  }
});
