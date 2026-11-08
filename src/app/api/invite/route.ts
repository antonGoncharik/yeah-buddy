import { getAppShareUrl } from "@/features/telegram/index.server";
import { jsonError, jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

import { APP_SHARE_TEXT, LOAD_FAILED } from "@/shared/lib/core";

export const GET = sessionRoute(async (_session) => {
  const url = await getAppShareUrl();
  if (!url) {
    return jsonError(LOAD_FAILED, 404);
  }

  return jsonOk({ url, text: APP_SHARE_TEXT });
});
