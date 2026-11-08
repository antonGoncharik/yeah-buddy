import { join } from "node:path";

import { Bot, GrammyError, InlineKeyboard, InputFile } from "grammy";
import { buddyStartPayload } from "@/entities/buddy";
import { coachStartPayload } from "@/entities/coach";
import { registerDonatePayments } from "@/entities/donate/index.server";
import {
  classifyStart,
  inboxMenuStartPayload,
  readInboxChatId,
} from "@/entities/inbox";
import type { PublicProgramId } from "@/entities/share";
import {
  featuredProgramPreset,
  type JoyDoodle,
  joyPhotoPath,
  programChatMessage,
  programStartPayload,
  SHARE_TO_CHAT,
} from "@/entities/share";
import {
  botInlineResults,
  joyPhotoOrigin,
} from "@/entities/share/index.server";
import {
  resolveAppShareUrl,
  resolveBarbellPlayUrl,
  resolveBuddyShareUrl,
  resolveCoachShareUrl,
  resolvePackShareUrl,
  resolveProgramShareUrl,
  telegramBotChatUrl,
  withStart,
  withStartApp,
} from "@/entities/telegram";
import {
  openInboxStart,
  registerInbox,
} from "@/features/inbox/@x/telegram/index.server";

import { registerMealChat } from "@/features/meal-chat/@x/telegram/index.server";

import type { ServerEnv } from "@/shared/config";
import { getServerEnv } from "@/shared/config/index.server";
import {
  BOT_OPEN_DIARY,
  BOT_PACK_START,
  BOT_PROGRAM_START,
  BOT_START,
  BOT_YEAH_BUDDY,
  BUDDY_BOT_OPEN,
  BUDDY_BOT_TEXT,
  COACH_BOT_OPEN,
  COACH_BOT_TEXT,
} from "@/shared/lib/core";
import {
  isPermanentChatBlock,
  withTelegramSendSlot,
} from "@/shared/lib/telegram";
import {
  replyStartSticker,
  syncBotMenuCommands,
  trexStickerFileId,
  withTelegramRetry,
} from "@/shared/lib/telegram/index.server";
import { registerAssistantChat, registerBotCommands } from "./bot-commands";

let bot: Bot | null = null;
let botUsername: string | null | undefined;
let botUsernameRetryAfter = 0;

export function getMiniAppUrl(env: ServerEnv = getServerEnv()): string | null {
  const candidate = env.TELEGRAM_MINI_APP_URL || env.NEXT_PUBLIC_APP_URL;
  if (!candidate) {
    return null;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:") {
      return null;
    }

    return candidate;
  } catch {
    return null;
  }
}

export { withStartApp } from "@/entities/telegram";

export async function getAppShareUrl(
  env: ServerEnv = getServerEnv(),
): Promise<string | null> {
  return resolveAppShareUrl({
    miniAppUrl: getMiniAppUrl(env),
    botUsername: await getBotUsername(),
  });
}

export async function getPackShareUrl(token: string): Promise<string | null> {
  return resolvePackShareUrl(token, await getAppShareUrl());
}

export async function getCoachShareUrl(token: string): Promise<string | null> {
  return resolveCoachShareUrl(token, await getAppShareUrl());
}

export async function getBuddyShareUrl(token: string): Promise<string | null> {
  return resolveBuddyShareUrl(token, await getAppShareUrl());
}

export async function getProgramShareUrl(
  id: PublicProgramId,
): Promise<string | null> {
  return resolveProgramShareUrl(id, await getAppShareUrl());
}

export async function getBarbellPlayShareUrl(
  env: ServerEnv = getServerEnv(),
): Promise<string | null> {
  return resolveBarbellPlayUrl({
    miniAppUrl: getMiniAppUrl(env),
    appUrl: await getAppShareUrl(env),
  });
}

export async function getInboxOpenUrl(
  env: ServerEnv = getServerEnv(),
): Promise<string | null> {
  if (readInboxChatId(env.INBOX_CHAT_ID) == null) {
    return null;
  }

  const share = await getAppShareUrl(env);
  if (!share) {
    return null;
  }

  const chat = telegramBotChatUrl(share);
  if (!chat) {
    return null;
  }

  return withStart(chat, inboxMenuStartPayload());
}

export function createBot(env: ServerEnv = getServerEnv()): Bot {
  if (bot) {
    return bot;
  }

  const instance = new Bot(env.TELEGRAM_BOT_TOKEN);

  instance.command("start", async (ctx) => {
    const payload = typeof ctx.match === "string" ? ctx.match.trim() : "";
    const start = classifyStart(payload);
    if (start.kind === "inbox") {
      await openInboxStart(ctx, start.topic);
      return;
    }

    await replyStartSticker(ctx);

    const miniAppUrl = getMiniAppUrl();
    if (!miniAppUrl) {
      await ctx.reply(BOT_START);
      return;
    }

    if (start.kind === "program") {
      const buttonUrl = withStartApp(miniAppUrl, programStartPayload(start.id));
      await ctx.reply(programChatMessage(featuredProgramPreset(start.id)), {
        reply_markup: new InlineKeyboard().webApp(BOT_PROGRAM_START, buttonUrl),
      });
      return;
    }

    if (start.kind === "coach") {
      const buttonUrl = withStartApp(
        miniAppUrl,
        coachStartPayload(start.token),
      );
      await ctx.reply(COACH_BOT_TEXT, {
        reply_markup: new InlineKeyboard().webApp(COACH_BOT_OPEN, buttonUrl),
      });
      return;
    }

    if (start.kind === "buddy") {
      const buttonUrl = withStartApp(
        miniAppUrl,
        buddyStartPayload(start.token),
      );
      await ctx.reply(BUDDY_BOT_TEXT, {
        reply_markup: new InlineKeyboard().webApp(BUDDY_BOT_OPEN, buttonUrl),
      });
      return;
    }

    const buttonUrl =
      start.kind === "pack"
        ? withStartApp(miniAppUrl, start.token)
        : miniAppUrl;

    if (start.kind === "pack") {
      const { packBotReply } = await import(
        "@/features/share/@x/telegram/index.server"
      );
      const reply = await packBotReply(start.token);
      if (reply) {
        await ctx.reply(reply.text, {
          reply_markup: new InlineKeyboard().webApp(BOT_PACK_START, buttonUrl),
        });
        return;
      }
    }

    await ctx.reply(BOT_START, {
      // web_app buttons are URL-only; fullscreen is requested in the Mini App (Bot API 8.0+).
      ...replyMarkup(buttonUrl),
    });
  });

  instance.command("yeah", async (ctx) => {
    await ctx.reply(BOT_YEAH_BUDDY);
  });

  registerDonatePayments(instance);
  registerBotCommands(instance, env);
  registerMealChat(instance);
  registerAssistantChat(instance);
  registerInbox(instance);
  void syncBotMenuCommands(instance.api);

  instance.on("inline_query", async (ctx) => {
    const env = getServerEnv();
    const photoOrigin =
      joyPhotoOrigin(env.NEXT_PUBLIC_APP_URL) ??
      joyPhotoOrigin(env.TELEGRAM_MINI_APP_URL);
    const installUrl = await getAppShareUrl(env);
    if (!photoOrigin || !installUrl) {
      await ctx.answerInlineQuery([]);
      return;
    }

    await ctx.answerInlineQuery(
      botInlineResults({
        query: ctx.inlineQuery.query,
        photoOrigin,
        installUrl,
        miniAppUrl: getMiniAppUrl(env),
        stickerFileId: trexStickerFileId(),
        weekSecret: env.SESSION_SECRET,
      }),
      { cache_time: 15, is_personal: false },
    );
  });

  bot = instance;
  return instance;
}

export type DiarySendResult = "sent" | "blocked" | "failed";

export async function sendDiaryMessage(
  chatId: number,
  text: string,
  env: ServerEnv = getServerEnv(),
): Promise<DiarySendResult> {
  const miniAppUrl = getMiniAppUrl(env);
  try {
    await withTelegramSendSlot(() =>
      withTelegramRetry(() =>
        createBot(env).api.sendMessage(chatId, text, replyMarkup(miniAppUrl)),
      ),
    );
    return "sent";
  } catch (error) {
    return diarySendError(error);
  }
}

export async function sendDiaryCard(
  chatId: number,
  input: { photoUrl: string; caption: string; inlineQuery: string },
  env: ServerEnv = getServerEnv(),
): Promise<DiarySendResult> {
  const miniAppUrl = getMiniAppUrl(env);
  const caption =
    input.caption.length <= 1024
      ? input.caption
      : `${input.caption.slice(0, 1023)}…`;
  try {
    await withTelegramSendSlot(() =>
      withTelegramRetry(() =>
        createBot(env).api.sendPhoto(chatId, input.photoUrl, {
          caption,
          ...replyMarkup(miniAppUrl, input.inlineQuery),
        }),
      ),
    );
    return "sent";
  } catch (error) {
    return diarySendError(error);
  }
}

export async function sendDiaryCardJpeg(
  chatId: number,
  input: { jpeg: Buffer; caption: string; inlineQuery: string },
  env: ServerEnv = getServerEnv(),
): Promise<DiarySendResult> {
  const miniAppUrl = getMiniAppUrl(env);
  const caption =
    input.caption.length <= 1024
      ? input.caption
      : `${input.caption.slice(0, 1023)}…`;
  const photo = new InputFile(input.jpeg, "card.jpg");
  try {
    await withTelegramSendSlot(() =>
      withTelegramRetry(() =>
        createBot(env).api.sendPhoto(chatId, photo, {
          caption,
          ...replyMarkup(miniAppUrl, input.inlineQuery),
        }),
      ),
    );
    return "sent";
  } catch (error) {
    return diarySendError(error);
  }
}

export async function sendDiaryPhoto(
  chatId: number,
  input: {
    doodle: JoyDoodle;
    caption: string;
    inlineQuery?: string | null;
  },
  env: ServerEnv = getServerEnv(),
): Promise<DiarySendResult> {
  const miniAppUrl = getMiniAppUrl(env);
  try {
    await withTelegramSendSlot(() =>
      withTelegramRetry(() =>
        createBot(env).api.sendPhoto(chatId, shareDoodleFile(input.doodle), {
          caption: input.caption,
          ...replyMarkup(miniAppUrl, input.inlineQuery),
        }),
      ),
    );
    return "sent";
  } catch (error) {
    return diarySendError(error);
  }
}

function shareDoodleFile(doodle: JoyDoodle): InputFile {
  return new InputFile(
    join(process.cwd(), "public", joyPhotoPath(doodle).slice(1)),
  );
}

function replyMarkup(
  miniAppUrl: string | null,
  inlineQuery?: string | null,
): { reply_markup: InlineKeyboard } | Record<string, never> {
  if (!miniAppUrl && !inlineQuery) {
    return {};
  }

  const keyboard = new InlineKeyboard();
  if (miniAppUrl) {
    keyboard.webApp(BOT_OPEN_DIARY, miniAppUrl);
  }
  if (inlineQuery) {
    if (miniAppUrl) {
      keyboard.row();
    }
    keyboard.switchInline(SHARE_TO_CHAT, inlineQuery);
  }
  return { reply_markup: keyboard };
}

function diarySendError(error: unknown): DiarySendResult {
  if (error instanceof GrammyError && isBlockedChat(error)) {
    return "blocked";
  }
  console.error(error);
  return "failed";
}

function isBlockedChat(error: GrammyError): boolean {
  return isPermanentChatBlock({
    error_code: error.error_code,
    description: error.description,
  });
}

async function getBotUsername(
  env: ServerEnv = getServerEnv(),
): Promise<string | null> {
  const fromEnv = env.TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, "");
  if (fromEnv) {
    return fromEnv;
  }

  if (typeof botUsername === "string" && botUsername.length > 0) {
    return botUsername;
  }

  if (botUsername === null && Date.now() < botUsernameRetryAfter) {
    return null;
  }

  try {
    const me = await createBot(env).api.getMe();
    botUsername = me.username ?? null;
    return botUsername;
  } catch {
    botUsername = null;
    botUsernameRetryAfter = Date.now() + 60_000;
    return null;
  }
}
