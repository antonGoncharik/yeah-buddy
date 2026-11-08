import type { NextResponse } from "next/server";

import { failRoute, jsonError, jsonOk } from "@/shared/api";
import "@/features/telegram/index.server";
import {
  completeSessionAsPlanned,
  completeSessionSchema,
} from "@/entities/workout/index.server";

import { requireSession } from "@/shared/lib/auth/index.server";
import { CHECK_FIELDS } from "@/shared/lib/core";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(
  request: Request,
  context: RouteContext,
): Promise<NextResponse> {
  const auth = await requireSession();
  if ("response" in auth) {
    return auth.response;
  }

  const { id } = await context.params;

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = completeSessionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(CHECK_FIELDS, 400);
  }

  try {
    const detail = await completeSessionAsPlanned(
      auth.session.userId,
      id,
      parsed.data,
    );
    if (!detail) {
      return jsonError("Тренировка не найдена.", 404);
    }

    return jsonOk(detail);
  } catch (error) {
    return failRoute(error);
  }
}
