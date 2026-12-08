import { ApiError } from "@/shared/api";
import { readApiError } from "@/shared/lib/core";
import type { AssistantActionCard } from "./actions-public";
import { ASSISTANT_FAILED } from "./copy";
import {
  type AssistantStreamEvent,
  createAssistantSseParser,
  takeAssistantResult,
} from "./stream-events";

export async function requestAssistantReply(
  body: {
    message: string;
    history: Array<{ role: "user" | "assistant"; text: string }>;
  },
  handlers: {
    onOpen?: () => void;
    onDelta: (text: string) => void;
    signal?: AbortSignal;
  },
): Promise<{
  answer: string;
  remaining: number | null;
  actions: AssistantActionCard[];
}> {
  const response = await fetch("/api/ai/assistant", {
    method: "POST",
    headers: {
      Accept: "text/event-stream",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: handlers.signal,
  });

  if (!response.ok) {
    const data: unknown = await response.json().catch(() => null);
    throw new ApiError(
      readApiError(data) ?? ASSISTANT_FAILED,
      response.status,
      data,
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/event-stream") || !response.body) {
    throw new Error(ASSISTANT_FAILED);
  }

  handlers.onOpen?.();
  try {
    return await consumeAssistantStream(response.body, handlers.onDelta);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }
    if (error instanceof Error && error.message.trim().length > 0) {
      if (error.name === "TimeoutError") {
        throw new Error(ASSISTANT_FAILED);
      }
      throw error;
    }
    throw new Error(ASSISTANT_FAILED);
  }
}

export async function consumeAssistantStream(
  body: ReadableStream<Uint8Array>,
  onDelta: (text: string) => void,
): Promise<{
  answer: string;
  remaining: number | null;
  actions: AssistantActionCard[];
}> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const parser = createAssistantSseParser();
  const events: AssistantStreamEvent[] = [];

  const take = (batch: AssistantStreamEvent[]) => {
    for (const event of batch) {
      if (event.type === "delta" && event.text.length > 0) {
        onDelta(event.text);
      }
      events.push(event);
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      take(parser.push(decoder.decode(value, { stream: true })));
    }
    take(parser.push(decoder.decode()));
    take(parser.finish());
  } finally {
    reader.releaseLock();
  }

  return takeAssistantResult(events);
}
