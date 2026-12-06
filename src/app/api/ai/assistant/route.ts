import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ASSISTANT_ANSWER_MAX,
  ASSISTANT_HISTORY_TURNS,
  ASSISTANT_MESSAGE_MAX,
  ReviewError,
  reviewStatus,
} from "@/entities/ai";
import {
  assistantEventStream,
  openAssistantAnswer,
} from "@/entities/ai/index.server";
import { trackAiRequest } from "@/entities/growth/analytics/index.server";
import {
  failRoute,
  jsonError,
  parseJsonSchema,
  rateLimitUser,
} from "@/shared/api";
import { sessionRoute } from "@/shared/api/index.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 90;

const turnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  text: z.string().trim().min(1).max(ASSISTANT_ANSWER_MAX),
});

const bodySchema = z.object({
  message: z.string().trim().min(2).max(ASSISTANT_MESSAGE_MAX),
  history: z.array(turnSchema).max(ASSISTANT_HISTORY_TURNS).optional(),
});

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

export const POST = sessionRoute(async (session, request) => {
  const limited = rateLimitUser(session.userId, "assistant", 20, 60_000);
  if (limited) {
    return limited;
  }

  const parsed = await parseJsonSchema(request, bodySchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  const abort = new AbortController();
  const onClientAbort = () => abort.abort();
  request.signal.addEventListener("abort", onClientAbort, { once: true });

  try {
    const opened = await openAssistantAnswer(
      session.userId,
      parsed.data.message,
      parsed.data.history ?? [],
      abort.signal,
    );
    const stream = assistantEventStream(opened, abort, (ok) => {
      void trackAiRequest(session.userId, "assistant", ok).catch((error) => {
        console.error(error);
      });
    });
    return new NextResponse(stream, {
      headers: {
        "Cache-Control": "no-cache, no-transform",
        "Content-Type": "text/event-stream; charset=utf-8",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    if (abort.signal.aborted || isAbortError(error)) {
      return new NextResponse(null, { status: 204 });
    }
    await trackAiRequest(session.userId, "assistant", false);
    return failRoute(error, [
      (err) =>
        err instanceof ReviewError
          ? jsonError(err.message, reviewStatus(err.code), {
              remaining: err.code === "QUOTA" ? 0 : undefined,
            })
          : null,
    ]);
  }
});
