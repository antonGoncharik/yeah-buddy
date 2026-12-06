import { z } from "zod";

import {
  listBrowserPasskeys,
  removeBrowserPasskey,
  whenBrowserAuth,
} from "@/features/browser-auth/index.server";

import { jsonError, jsonOk, rateLimitUser } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";
import { CHECK_FIELDS } from "@/shared/lib/core";

const deleteSchema = z.object({
  id: z.string().min(16).max(512),
});

export const GET = sessionRoute(
  async (session) => {
    const credentials = await listBrowserPasskeys(session.userId);
    return jsonOk({ credentials });
  },
  [whenBrowserAuth],
);

export const DELETE = sessionRoute(
  async (session, request) => {
    const limited = rateLimitUser(session.userId, "passkey_delete", 20, 60_000);
    if (limited) {
      return limited;
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError(CHECK_FIELDS, 400);
    }

    const parsed = deleteSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(CHECK_FIELDS, 400);
    }

    await removeBrowserPasskey(session.userId, parsed.data.id);
    return jsonOk({ ok: true });
  },
  [whenBrowserAuth],
);
