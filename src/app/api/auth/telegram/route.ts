import type { NextResponse } from "next/server";
import { z } from "zod";
import { ensureInitialData } from "@/entities/food/index.server";

import { classifyStartAttribution } from "@/entities/growth/analytics";
import { upsertTelegramUser } from "@/entities/user/index.server";

import { rememberUserTimezone } from "@/features/telegram/index.server";
import { failRoute, jsonError, jsonOk } from "@/shared/api";
import { getServerEnv } from "@/shared/config/index.server";
import { setSessionCookie } from "@/shared/lib/auth/index.server";
import { OPEN_VIA_BOT } from "@/shared/lib/core";
import {
  readStartParamFromInitData,
  verifyTelegramInitData,
} from "@/shared/lib/telegram/index.server";

const bodySchema = z.object({
  initData: z.string().min(1),
  timeZone: z.string().max(64).optional(),
});

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(OPEN_VIA_BOT, 401);
  }

  const parsedBody = bodySchema.safeParse(body);
  if (!parsedBody.success) {
    return jsonError(OPEN_VIA_BOT, 401);
  }

  let env: ReturnType<typeof getServerEnv>;
  try {
    env = getServerEnv();
  } catch (error) {
    return failRoute(error);
  }

  const telegramUser = verifyTelegramInitData(
    parsedBody.data.initData,
    env.TELEGRAM_BOT_TOKEN,
  );
  if (!telegramUser) {
    return jsonError(OPEN_VIA_BOT, 401);
  }

  try {
    const startParam = readStartParamFromInitData(parsedBody.data.initData);
    const attribution =
      startParam != null ? classifyStartAttribution(startParam) : null;
    const { user } = await upsertTelegramUser(
      telegramUser,
      attribution ? { kind: attribution.kind, ref: attribution.ref } : null,
    );
    await ensureInitialData(user.id);
    await rememberUserTimezone(user.id, parsedBody.data.timeZone);
    await setSessionCookie({
      userId: user.id,
      telegramId: user.telegram_id,
    });

    return jsonOk({ ok: true, userId: user.id, user });
  } catch (error) {
    return failRoute(error);
  }
}
