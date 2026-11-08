import type { NextResponse } from "next/server";
import { ensureInitialData } from "@/entities/food/index.server";

import { upsertTelegramUser } from "@/entities/user/index.server";

import { failRoute, jsonError, jsonOk } from "@/shared/api";
import { setSessionCookie } from "@/shared/lib/auth/index.server";

const DEV_TELEGRAM_ID = -1;

function devAuthAllowed(): boolean {
  if (process.env.VERCEL_ENV === "production") {
    return false;
  }
  if (process.env.NODE_ENV === "production") {
    return false;
  }
  return process.env.ALLOW_DEV_AUTH === "1";
}

export async function POST(): Promise<NextResponse> {
  if (!devAuthAllowed()) {
    return jsonError("Not found", 404);
  }

  try {
    const { user } = await upsertTelegramUser({
      id: DEV_TELEGRAM_ID,
      username: "dev",
      first_name: "Dev",
      language_code: "ru",
    });
    await ensureInitialData(user.id);
    await setSessionCookie({
      userId: user.id,
      telegramId: user.telegram_id,
    });

    return jsonOk({ ok: true, userId: user.id, user, dev: true });
  } catch (error) {
    return failRoute(error);
  }
}
