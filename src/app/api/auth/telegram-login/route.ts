import type { NextResponse } from "next/server";
import { z } from "zod";
import { ensureInitialData } from "@/entities/food/index.server";
import { upsertTelegramUser } from "@/entities/user/index.server";
import { rememberUserTimezone } from "@/features/telegram/index.server";

import { failRoute, jsonError, jsonOk, rateLimitIp } from "@/shared/api";
import { getServerEnv } from "@/shared/config/index.server";
import { setSessionCookie } from "@/shared/lib/auth/index.server";
import { BROWSER_SIGN_IN_FAILED, CHECK_FIELDS } from "@/shared/lib/core";
import { verifyTelegramLoginWidget } from "@/shared/lib/telegram/index.server";

const bodySchema = z.object({
  id: z.string().regex(/^\d{1,16}$/),
  first_name: z.string().max(128).optional(),
  last_name: z.string().max(128).optional(),
  username: z.string().max(64).optional(),
  photo_url: z.string().max(512).optional(),
  auth_date: z.string().regex(/^\d{1,12}$/),
  hash: z.string().regex(/^[a-f0-9]{64}$/i),
  timeZone: z.string().max(64).optional(),
});

export async function POST(request: Request): Promise<NextResponse> {
  const limited = rateLimitIp(request, "telegram_login", 20, 60_000);
  if (limited) {
    return limited;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(CHECK_FIELDS, 400);
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(CHECK_FIELDS, 400);
  }

  let env: ReturnType<typeof getServerEnv>;
  try {
    env = getServerEnv();
  } catch (error) {
    return failRoute(error);
  }

  const fields: Record<string, string> = {
    id: parsed.data.id,
    auth_date: parsed.data.auth_date,
    hash: parsed.data.hash,
  };
  if (parsed.data.first_name) {
    fields.first_name = parsed.data.first_name;
  }
  if (parsed.data.last_name) {
    fields.last_name = parsed.data.last_name;
  }
  if (parsed.data.username) {
    fields.username = parsed.data.username;
  }
  if (parsed.data.photo_url) {
    fields.photo_url = parsed.data.photo_url;
  }
  const telegramUser = verifyTelegramLoginWidget(
    fields,
    env.TELEGRAM_BOT_TOKEN,
  );
  if (!telegramUser) {
    return jsonError(BROWSER_SIGN_IN_FAILED, 401);
  }

  try {
    const { user } = await upsertTelegramUser(telegramUser);
    await ensureInitialData(user.id);
    await rememberUserTimezone(user.id, parsed.data.timeZone);
    await setSessionCookie({
      userId: user.id,
      telegramId: user.telegram_id,
    });
    return jsonOk({ ok: true, userId: user.id });
  } catch (error) {
    return failRoute(error);
  }
}
