import { deleteUserById } from "@/entities/user/index.server";

import { jsonOk } from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

import { clearSessionCookie } from "@/shared/lib/auth/index.server";

export const DELETE = sessionRoute(async (session) => {
  await deleteUserById(session.userId);
  await clearSessionCookie();
  return jsonOk({ deleted: true });
});
