import { z } from "zod";
import { recordFunnelEvent } from "@/entities/funnel/index.server";

import { trackEvent } from "@/entities/growth/analytics/index.server";

import { barbellInlineQuery, barbellShareCaption } from "@/entities/share";
import {
  barbellInlineResults,
  joyPhotoOrigin,
} from "@/entities/share/index.server";
import { dailyChallenge } from "@/entities/workout";
import {
  createBot,
  getAppShareUrl,
  getMiniAppUrl,
} from "@/features/telegram/index.server";
import { jsonError, jsonOk, parseJsonSchema } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

import { getServerEnv } from "@/shared/config/index.server";
import { CHECK_FIELDS, LOAD_FAILED } from "@/shared/lib/core";

const barbellShareSchema = z.object({
  dayKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  targetKg: z.number().gt(0).lt(500),
  moves: z.number().int().min(1).max(40),
});

export const POST = sessionRoute(async (session, request) => {
  const parsed = await parseJsonSchema(request, barbellShareSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  const { dayKey, targetKg, moves } = parsed.data;
  const challenge = dailyChallenge(dayKey);
  if (!challenge || challenge.targetKg !== targetKg) {
    return jsonError(CHECK_FIELDS, 400);
  }

  if (moves < challenge.parMoves) {
    return jsonError(CHECK_FIELDS, 400);
  }

  const env = getServerEnv();
  const photoOrigin =
    joyPhotoOrigin(env.NEXT_PUBLIC_APP_URL) ??
    joyPhotoOrigin(env.TELEGRAM_MINI_APP_URL);
  const installUrl = await getAppShareUrl();
  if (!photoOrigin || !installUrl) {
    return jsonError(LOAD_FAILED, 404);
  }

  const facts = {
    dayKey,
    targetKg,
    moves,
    parMoves: challenge.parMoves,
  };
  const query = barbellInlineQuery(facts);
  const [result] = barbellInlineResults({
    facts,
    photoOrigin,
    installUrl,
    miniAppUrl: getMiniAppUrl(env),
  });
  if (!result) {
    return jsonError(LOAD_FAILED, 404);
  }

  let id: string | null = null;
  try {
    const prepared = await createBot(env).api.savePreparedInlineMessage(
      session.telegramId,
      result,
      {
        allow_user_chats: true,
        allow_group_chats: true,
        allow_channel_chats: true,
      },
    );
    id = prepared.id;
  } catch (error) {
    console.error(error);
  }

  await recordFunnelEvent(session.userId, "share");
  await trackEvent(session.userId, "share_send", { channel: "barbell" });
  return jsonOk({
    id,
    query,
    photo_url: result.photo_url,
    caption: barbellShareCaption(facts),
    install_url: installUrl,
  });
});
