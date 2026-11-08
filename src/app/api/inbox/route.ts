import { isInboxAuthor, readInboxChatId } from "@/entities/inbox";
import { getInboxOpenUrl } from "@/features/telegram/index.server";
import { jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

import { getServerEnv } from "@/shared/config/index.server";

export const GET = sessionRoute(async (session) => {
  const inboxChatId = getServerEnv().INBOX_CHAT_ID;
  if (
    readInboxChatId(inboxChatId) == null ||
    isInboxAuthor(session.telegramId, inboxChatId)
  ) {
    return jsonOk({ url: null });
  }

  const url = await getInboxOpenUrl();
  return jsonOk({ url });
});
