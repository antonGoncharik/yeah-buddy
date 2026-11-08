import { exportUserAccount } from "@/entities/user/index.server";

import { jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const GET = sessionRoute(async (session) => {
  const dump = await exportUserAccount(session.userId);
  return jsonOk({ export: dump });
});
