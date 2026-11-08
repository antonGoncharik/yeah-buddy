import { recordFunnelEvent } from "@/entities/funnel/index.server";

import { trackEvent } from "@/entities/growth/analytics/index.server";

import {
  encodeWeekCard,
  joyPhotoOrigin,
  loadWeekCard,
  WEEK_CARD_EMPTY,
  weekCardCaption,
  weekCardPhotoUrl,
  weekInlineResults,
} from "@/entities/share/index.server";
import { createBot, getAppShareUrl } from "@/features/telegram/index.server";
import { failRoute, jsonError, jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

import { getServerEnv } from "@/shared/config/index.server";
import { LOAD_FAILED } from "@/shared/lib/core";

export const POST = sessionRoute(async (session) => {
  let card: Awaited<ReturnType<typeof loadWeekCard>>;
  try {
    card = await loadWeekCard(session.userId);
  } catch (error) {
    return failRoute(error);
  }
  if (!card) {
    return jsonError(WEEK_CARD_EMPTY, 400);
  }

  const env = getServerEnv();
  const photoOrigin =
    joyPhotoOrigin(env.NEXT_PUBLIC_APP_URL) ??
    joyPhotoOrigin(env.TELEGRAM_MINI_APP_URL);
  const installUrl = await getAppShareUrl();
  if (!photoOrigin || !installUrl) {
    return jsonError(LOAD_FAILED, 404);
  }

  const query = encodeWeekCard(card, env.SESSION_SECRET);
  const [result] = weekInlineResults({
    query,
    photoOrigin,
    installUrl,
    secret: env.SESSION_SECRET,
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
  await trackEvent(session.userId, "share_send", { channel: "week" });
  return jsonOk({
    id,
    query,
    photo_url: weekCardPhotoUrl(photoOrigin, query),
    caption: weekCardCaption(card),
    install_url: installUrl,
  });
});
