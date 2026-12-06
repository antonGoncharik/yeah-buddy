import {
  finishPasskeyRegistration,
  whenBrowserAuth,
} from "@/features/browser-auth/index.server";

import { jsonError, jsonOk, rateLimitUser } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";
import { CHECK_FIELDS } from "@/shared/lib/core";

export const POST = sessionRoute(
  async (session, request) => {
    const limited = rateLimitUser(
      session.userId,
      "passkey_register",
      10,
      60_000,
    );
    if (limited) {
      return limited;
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError(CHECK_FIELDS, 400);
    }

    await finishPasskeyRegistration(session.userId, request, body);
    return jsonOk({ ok: true });
  },
  [whenBrowserAuth],
);
