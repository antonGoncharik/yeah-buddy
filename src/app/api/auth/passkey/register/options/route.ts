import {
  beginPasskeyRegistration,
  whenBrowserAuth,
} from "@/features/browser-auth/index.server";

import { jsonOk, rateLimitUser } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const POST = sessionRoute(
  async (session, request) => {
    const limited = rateLimitUser(
      session.userId,
      "passkey_register_options",
      10,
      60_000,
    );
    if (limited) {
      return limited;
    }
    return jsonOk(await beginPasskeyRegistration(session.userId, request));
  },
  [whenBrowserAuth],
);
