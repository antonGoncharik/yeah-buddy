import { captureServerError } from "@/shared/lib/monitoring";
import { ReviewError } from "./errors";

const BLOCKED_FINISH = new Set([
  "SAFETY",
  "RECITATION",
  "BLOCKLIST",
  "PROHIBITED_CONTENT",
  "SPII",
]);

function createSseDataParser() {
  let buffer = "";

  function dataFrom(block: string): string | null {
    const lines: string[] = [];
    for (const line of block.split("\n")) {
      if (!line.startsWith("data:")) {
        continue;
      }
      lines.push(line.slice("data:".length).replace(/^ /, ""));
    }
    if (lines.length === 0) {
      return null;
    }
    const data = lines.join("\n").trim();
    if (data.length === 0 || data === "[DONE]") {
      return null;
    }
    return data;
  }

  function drain(final: boolean): string[] {
    buffer = buffer.replace(/\r\n/g, "\n");
    const out: string[] = [];
    let split = buffer.indexOf("\n\n");
    while (split >= 0) {
      const data = dataFrom(buffer.slice(0, split));
      buffer = buffer.slice(split + 2);
      if (data) {
        out.push(data);
      }
      split = buffer.indexOf("\n\n");
    }
    if (final) {
      const tail = buffer.trim();
      buffer = "";
      if (tail.length > 0) {
        const data = dataFrom(tail);
        if (data) {
          out.push(data);
        }
      }
    }
    return out;
  }

  return {
    push(chunk: string): string[] {
      buffer += chunk;
      return drain(false);
    },
    finish(): string[] {
      return drain(true);
    },
  };
}

export function textDeltaFromGeminiEvent(
  payload: unknown,
  failedMessage: string,
): string {
  if (!payload || typeof payload !== "object") {
    throw new ReviewError("GEMINI", failedMessage);
  }
  if ("error" in payload && payload.error) {
    console.error("gemini stream error", payload);
    captureServerError(new Error("gemini stream error"), {
      subsystem: "gemini",
      purpose: "assistant",
      reason: "stream_error",
    });
    throw new ReviewError("GEMINI", failedMessage);
  }

  const record = payload as {
    promptFeedback?: { blockReason?: unknown };
    candidates?: Array<{
      finishReason?: unknown;
      content?: { parts?: Array<{ text?: unknown; thought?: unknown }> };
    }>;
  };
  const candidate = record.candidates?.[0];
  let text = "";
  for (const part of candidate?.content?.parts ?? []) {
    if (part.thought === true) {
      continue;
    }
    if (typeof part.text === "string") {
      text += part.text;
    }
  }
  if (text.length > 0) {
    return text;
  }

  const block = record.promptFeedback?.blockReason;
  if (typeof block === "string" && block.length > 0) {
    throw new ReviewError("GEMINI", failedMessage);
  }
  if (
    typeof candidate?.finishReason === "string" &&
    BLOCKED_FINISH.has(candidate.finishReason)
  ) {
    captureServerError(new Error("gemini stream blocked"), {
      subsystem: "gemini",
      purpose: "assistant",
      reason: candidate.finishReason,
    });
    throw new ReviewError("GEMINI", failedMessage);
  }
  return text;
}

export async function* readGeminiSseDeltas(
  body: ReadableStream<Uint8Array>,
  failedMessage: string,
): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const parser = createSseDataParser();

  const emit = (raw: string): string | null => {
    let payload: unknown;
    try {
      payload = JSON.parse(raw);
    } catch {
      throw new ReviewError("GEMINI", failedMessage);
    }
    const delta = textDeltaFromGeminiEvent(payload, failedMessage);
    return delta.length > 0 ? delta : null;
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      for (const raw of parser.push(decoder.decode(value, { stream: true }))) {
        const delta = emit(raw);
        if (delta) {
          yield delta;
        }
      }
    }
    for (const raw of parser.push(decoder.decode())) {
      const delta = emit(raw);
      if (delta) {
        yield delta;
      }
    }
    for (const raw of parser.finish()) {
      const delta = emit(raw);
      if (delta) {
        yield delta;
      }
    }
  } finally {
    reader.releaseLock();
  }
}
