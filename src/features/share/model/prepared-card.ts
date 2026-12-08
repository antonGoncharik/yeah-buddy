import type { InlineQueryResult } from "grammy/types";
import type { NextResponse } from "next/server";

import { recordFunnelEvent } from "@/entities/funnel/index.server";
import { trackEvent } from "@/entities/growth/analytics/index.server";
import { joyPhotoOrigin } from "@/entities/share/index.server";
import {
  createBot,
  getAppShareUrl,
} from "@/features/telegram/@x/share/index.server";
import { failRoute, jsonError, jsonOk } from "@/shared/api";
import { getServerEnv } from "@/shared/config/index.server";
import type { SessionPayload } from "@/shared/lib/auth";
import { LOAD_FAILED } from "@/shared/lib/core";

/**
 * Saves a prepared inline card. A Telegram save failure still returns the
 * photo payload with `id: null`, matching the week and muscle-week routes.
 */
export async function postPreparedCardShare<T>(
  session: SessionPayload,
  input: {
    load: (userId: string) => Promise<T | null>;
    empty: string;
    encode: (card: T, secret: string) => string;
    results: (args: {
      query: string;
      photoOrigin: string;
      installUrl: string;
      secret: string;
    }) => readonly InlineQueryResult[];
    photoUrl: (origin: string, query: string) => string;
    caption: (card: T) => string;
    channel: string;
  },
): Promise<NextResponse> {
  let card: T | null;
  try {
    card = await input.load(session.userId);
  } catch (error) {
    return failRoute(error);
  }
  if (!card) {
    return jsonError(input.empty, 400);
  }

  const env = getServerEnv();
  const photoOrigin =
    joyPhotoOrigin(env.NEXT_PUBLIC_APP_URL) ??
    joyPhotoOrigin(env.TELEGRAM_MINI_APP_URL);
  const installUrl = await getAppShareUrl();
  if (!photoOrigin || !installUrl) {
    return jsonError(LOAD_FAILED, 404);
  }

  const query = input.encode(card, env.SESSION_SECRET);
  const [result] = input.results({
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
  await trackEvent(session.userId, "share_send", { channel: input.channel });
  return jsonOk({
    id,
    query,
    photo_url: input.photoUrl(photoOrigin, query),
    caption: input.caption(card),
    install_url: installUrl,
  });
}
