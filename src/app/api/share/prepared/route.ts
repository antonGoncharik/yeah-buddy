import { z } from "zod";
import { recordFunnelEvent } from "@/entities/funnel/index.server";

import { trackEvent } from "@/entities/growth/analytics/index.server";

import {
  JOY_KINDS,
  joyInlineQuery,
  joyMomentFromRequest,
  joyShareCaption,
  SHARE_FAILED,
  sanitizeJoyLift,
} from "@/entities/share";
import {
  joyInlinePhotoResult,
  joyPhotoOrigin,
  joyPhotoUrl,
} from "@/entities/share/index.server";
import { SESSION_FEELS } from "@/entities/workout";
import { createBot, getAppShareUrl } from "@/features/telegram/index.server";
import { jsonError, jsonOk, parseJsonSchema } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

import { getServerEnv } from "@/shared/config/index.server";
import { CHECK_FIELDS, LOAD_FAILED } from "@/shared/lib/core";

const joyShareRequestSchema = z.object({
  kind: z.enum(JOY_KINDS),
  feel: z.enum(SESSION_FEELS).nullable().optional(),
  sessions: z.number().int().min(1).max(10_000).optional(),
  proteinHits: z.number().int().min(0).max(400).optional(),
  recordName: z.string().min(1).max(40).optional(),
  lift: z
    .object({
      name: z.string().min(1).max(80),
      kg: z.number().gt(0).lt(1000),
    })
    .nullable()
    .optional(),
});

export const POST = sessionRoute(async (session, request) => {
  const parsed = await parseJsonSchema(request, joyShareRequestSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  const moment = joyMomentFromRequest(parsed.data);
  if (!moment) {
    return jsonError(CHECK_FIELDS, 400);
  }

  const lift = moment.allowKg ? sanitizeJoyLift(parsed.data.lift) : null;
  const line = joyShareCaption(moment.line, lift, moment.allowKg);
  const env = getServerEnv();
  const photoOrigin =
    joyPhotoOrigin(env.NEXT_PUBLIC_APP_URL) ??
    joyPhotoOrigin(env.TELEGRAM_MINI_APP_URL);
  const installUrl = await getAppShareUrl();
  if (!photoOrigin || !installUrl) {
    return jsonError(LOAD_FAILED, 404);
  }

  try {
    const prepared = await createBot(env).api.savePreparedInlineMessage(
      session.telegramId,
      joyInlinePhotoResult({
        id: `joy-${moment.kind}`,
        line,
        doodle: moment.doodle,
        photoOrigin,
        installUrl,
      }),
      {
        allow_user_chats: true,
        allow_group_chats: true,
        allow_channel_chats: true,
      },
    );
    await recordFunnelEvent(session.userId, "share");
    await trackEvent(session.userId, "share_send", {
      channel: "prepared",
    });
    return jsonOk({
      id: prepared.id,
      query: joyInlineQuery(moment, lift),
      photo_url: joyPhotoUrl(photoOrigin, moment.doodle),
      caption: line,
      install_url: installUrl,
    });
  } catch (error) {
    console.error(error);
    return jsonError(SHARE_FAILED, 400);
  }
});
