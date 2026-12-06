import { ASSISTANT_FAILED } from "./copy";

export type AssistantStreamEvent =
  | { type: "delta"; text: string }
  | { type: "done"; answer: string; remaining: number | null }
  | { type: "error"; message: string };

export function encodeAssistantStreamEvent(
  event: AssistantStreamEvent,
): string {
  if (event.type === "delta") {
    return `event: delta\ndata: ${JSON.stringify({ text: event.text })}\n\n`;
  }
  if (event.type === "error") {
    return `event: error\ndata: ${JSON.stringify({ message: event.message })}\n\n`;
  }
  return `event: done\ndata: ${JSON.stringify({
    answer: event.answer,
    remaining: event.remaining,
  })}\n\n`;
}

function readEvent(
  name: string,
  payload: unknown,
): AssistantStreamEvent | null {
  if (!payload || typeof payload !== "object") {
    throw new Error(ASSISTANT_FAILED);
  }
  if (
    name === "delta" &&
    "text" in payload &&
    typeof payload.text === "string"
  ) {
    return { type: "delta", text: payload.text };
  }
  if (
    name === "error" &&
    "message" in payload &&
    typeof payload.message === "string"
  ) {
    return { type: "error", message: payload.message };
  }
  if (
    name === "done" &&
    "answer" in payload &&
    typeof payload.answer === "string" &&
    "remaining" in payload &&
    (payload.remaining === null || typeof payload.remaining === "number")
  ) {
    return {
      type: "done",
      answer: payload.answer,
      remaining: payload.remaining,
    };
  }
  if (name === "delta" || name === "error" || name === "done") {
    throw new Error(ASSISTANT_FAILED);
  }
  return null;
}

function parseBlock(block: string): AssistantStreamEvent | null {
  let name = "";
  const data: string[] = [];
  for (const line of block.split("\n")) {
    if (line.length === 0 || line.startsWith(":")) {
      continue;
    }
    if (line.startsWith("event:")) {
      name = line.slice("event:".length).trim();
      continue;
    }
    if (line.startsWith("data:")) {
      data.push(line.slice("data:".length).replace(/^ /, ""));
    }
  }
  if (name.length === 0 || data.length === 0) {
    return null;
  }
  let payload: unknown;
  try {
    payload = JSON.parse(data.join("\n"));
  } catch {
    throw new Error(ASSISTANT_FAILED);
  }
  return readEvent(name, payload);
}

export function createAssistantSseParser() {
  let buffer = "";

  function drain(final: boolean): AssistantStreamEvent[] {
    buffer = buffer.replace(/\r\n/g, "\n");
    const events: AssistantStreamEvent[] = [];
    let split = buffer.indexOf("\n\n");
    while (split >= 0) {
      const parsed = parseBlock(buffer.slice(0, split));
      buffer = buffer.slice(split + 2);
      if (parsed) {
        events.push(parsed);
      }
      split = buffer.indexOf("\n\n");
    }
    if (final) {
      const tail = buffer.trim();
      buffer = "";
      if (tail.length > 0) {
        const parsed = parseBlock(tail);
        if (parsed) {
          events.push(parsed);
        }
      }
    }
    return events;
  }

  return {
    push(chunk: string): AssistantStreamEvent[] {
      buffer += chunk;
      return drain(false);
    },
    finish(): AssistantStreamEvent[] {
      return drain(true);
    },
  };
}

/** A reply counts only when `done` arrives and no `error` did. */
export function takeAssistantResult(events: AssistantStreamEvent[]): {
  answer: string;
  remaining: number | null;
} {
  for (const event of events) {
    if (event.type === "error") {
      const message = event.message.trim();
      throw new Error(message.length > 0 ? message : ASSISTANT_FAILED);
    }
  }

  let result: { answer: string; remaining: number | null } | null = null;
  for (const event of events) {
    if (event.type !== "done") {
      continue;
    }
    if (event.answer.trim().length === 0) {
      throw new Error(ASSISTANT_FAILED);
    }
    result = { answer: event.answer, remaining: event.remaining };
  }
  if (!result) {
    throw new Error(ASSISTANT_FAILED);
  }
  return result;
}
