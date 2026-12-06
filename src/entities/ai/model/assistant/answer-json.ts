import { z } from "zod";

const answerSchema = z.object({
  answer: z.string().trim().min(1),
});

const ESCAPES: Record<string, string> = {
  '"': '"',
  "\\": "\\",
  "/": "/",
  b: "\b",
  f: "\f",
  n: "\n",
  r: "\r",
  t: "\t",
};

export class AnswerJsonError extends Error {
  constructor() {
    super("incomplete");
    this.name = "AnswerJsonError";
  }
}

function isSpace(char: string): boolean {
  return char === " " || char === "\n" || char === "\r" || char === "\t";
}

/**
 * Pulls the `answer` string out of a JSON object as the bytes arrive.
 * The object still has to parse at the end; a cut-off stream is not an answer.
 */
export function createAnswerJsonReader(field = "answer") {
  const key = `"${field}"`;
  let raw = "";
  let scan = 0;
  let mode: "seek" | "value" | "done" = "seek";
  let slash: "no" | "yes" | "u" = "no";
  let unicode = "";
  let high: number | null = null;
  let value = "";

  function appendCode(code: number): void {
    if (high != null) {
      if (code >= 0xdc00 && code <= 0xdfff) {
        value += String.fromCharCode(high, code);
        high = null;
        return;
      }
      throw new AnswerJsonError();
    }
    if (code >= 0xd800 && code <= 0xdbff) {
      high = code;
      return;
    }
    if (code >= 0xdc00 && code <= 0xdfff) {
      throw new AnswerJsonError();
    }
    value += String.fromCharCode(code);
  }

  function push(chunk: string): string {
    if (chunk.length === 0) {
      return "";
    }
    const before = value.length;
    raw += chunk;
    while (scan < raw.length && mode !== "done") {
      if (mode === "seek") {
        const found = raw.indexOf(key, scan);
        if (found < 0) {
          scan = Math.max(0, raw.length - (key.length - 1));
          break;
        }
        let index = found + key.length;
        while (index < raw.length && raw[index] !== ":") {
          const char = raw[index];
          if (char == null || !isSpace(char)) {
            break;
          }
          index += 1;
        }
        if (index >= raw.length) {
          scan = found;
          break;
        }
        if (raw[index] !== ":") {
          scan = found + key.length;
          continue;
        }
        index += 1;
        while (index < raw.length && isSpace(raw[index] ?? "")) {
          index += 1;
        }
        if (index >= raw.length) {
          scan = found;
          break;
        }
        if (raw[index] !== '"') {
          throw new AnswerJsonError();
        }
        mode = "value";
        scan = index + 1;
        continue;
      }

      const char = raw[scan];
      if (char == null) {
        break;
      }
      if (slash === "u") {
        if (!/^[0-9a-fA-F]$/.test(char)) {
          throw new AnswerJsonError();
        }
        unicode += char;
        scan += 1;
        if (unicode.length === 4) {
          appendCode(Number.parseInt(unicode, 16));
          unicode = "";
          slash = "no";
        }
        continue;
      }
      if (slash === "yes") {
        if (char === "u") {
          slash = "u";
          unicode = "";
          scan += 1;
          continue;
        }
        const mapped = ESCAPES[char];
        if (mapped == null) {
          throw new AnswerJsonError();
        }
        value += mapped;
        slash = "no";
        scan += 1;
        continue;
      }
      if (char === "\\") {
        slash = "yes";
        scan += 1;
        continue;
      }
      if (char === '"') {
        if (high != null) {
          throw new AnswerJsonError();
        }
        mode = "done";
        scan += 1;
        break;
      }
      value += char;
      scan += 1;
    }
    return value.slice(before);
  }

  return {
    push,
    isDone: () => mode === "done",
    rawText: () => raw,
    decoded: () => value,
  };
}

export function readAnswerField(raw: string): string {
  const trimmed = raw.trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start < 0 || end <= start) {
      throw new AnswerJsonError();
    }
    try {
      parsed = JSON.parse(trimmed.slice(start, end + 1));
    } catch {
      throw new AnswerJsonError();
    }
  }

  const result = answerSchema.safeParse(parsed);
  if (!result.success) {
    throw new AnswerJsonError();
  }
  return result.data.answer;
}
