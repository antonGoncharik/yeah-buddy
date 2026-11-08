import { unskipLastTemplate } from "@/entities/workout/index.server";

import { jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const POST = sessionRoute(async (session) => {
  await unskipLastTemplate(session.userId);
  return jsonOk({ ok: true });
});
