import { z } from "zod";
import {
  AI_REVIEW_FAILED,
  AI_REVIEW_LIMIT,
  AI_REVIEW_NO_KEY,
} from "@/shared/lib/core";
import { captureServerError } from "@/shared/lib/monitoring";
import { ReviewError } from "./errors";
import {
  REVIEW_HEADLINE_CHARS,
  REVIEW_OBSERVATION_CHARS,
  REVIEW_OBSERVATION_MAX,
  REVIEW_SYSTEM_PROMPT,
  REVIEW_USER_LEAD,
  REVIEW_WATCH_CHARS,
  REVIEW_WATCH_MAX,
  reviewPromptPayload,
} from "./prompt";
import type { ReviewBrief, ReviewText, StoredReview } from "./types";

const reviewTextSchema = z.object({
  headline: z.string().trim().min(1).max(REVIEW_HEADLINE_CHARS),
  observations: z
    .array(z.string().trim().min(1).max(REVIEW_OBSERVATION_CHARS))
    .min(1)
    .max(REVIEW_OBSERVATION_MAX),
  watch: z
    .array(z.string().trim().min(1).max(REVIEW_WATCH_CHARS))
    .min(1)
    .max(REVIEW_WATCH_MAX),
});

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    headline: { type: "string" },
    observations: {
      type: "array",
      items: { type: "string" },
      minItems: 1,
      maxItems: REVIEW_OBSERVATION_MAX,
    },
    watch: {
      type: "array",
      items: { type: "string" },
      minItems: 1,
      maxItems: REVIEW_WATCH_MAX,
    },
  },
  required: ["headline", "observations", "watch"],
} as const;

const GEMINI_MODEL = "gemini-3.5-flash-lite";

export type GeminiPurpose =
  "plate" | "review" | "dictate" | "text" | "assistant";
const MINUTE_COOLDOWN_MS = 60_000;
const DEFAULT_COOLDOWN_MS = 15 * 60_000;
const MAX_COOLDOWN_MS = 86_400_000;
const TRANSIENT_MAX_RETRIES = 2;
const TRANSIENT_BACKOFF_MS = [600, 1_400] as const;
const MIN_RETRY_REMAINING_MS = 3_000;

// Per-process cooldown after 429; on serverless each instance has its own map, so rotation is uneven.
const cooledUntil = new Map<string, number>();

export function readGeminiKeys(
  purpose: GeminiPurpose,
  env: Record<string, string | undefined> = process.env,
): string[] {
  const raw = geminiKeyRaw(purpose, env);
  if (!raw) {
    return [];
  }

  const keys: string[] = [];
  for (const part of raw.split(",")) {
    const key = part.trim();
    if (!key || keys.includes(key)) {
      continue;
    }
    keys.push(key);
  }
  return keys;
}

export function readGeminiKey(
  purpose: GeminiPurpose,
  env: Record<string, string | undefined> = process.env,
): string | null {
  return readGeminiKeys(purpose, env)[0] ?? null;
}

export function noteGeminiLimited(
  key: string,
  until: number,
  store: Map<string, number> = cooledUntil,
): void {
  const current = store.get(key) ?? 0;
  if (until > current) {
    store.set(key, until);
  }
}

export function availableGeminiKeys(
  keys: string[],
  now: number,
  store: Map<string, number> = cooledUntil,
): string[] {
  return keys.filter((key) => (store.get(key) ?? 0) <= now);
}

export function geminiCooldownUntil(payload: unknown, now: number): number {
  return now + geminiCooldownMs(payload, now);
}

function geminiCooldownMs(payload: unknown, now: number): number {
  if (quotaText(payload).includes("perday")) {
    return Math.min(
      Math.max(msUntilPacificMidnight(now), MINUTE_COOLDOWN_MS),
      MAX_COOLDOWN_MS,
    );
  }

  const retryMs = readRetryDelayMs(payload);
  if (quotaText(payload).includes("perminute")) {
    return clampCooldown(retryMs ?? MINUTE_COOLDOWN_MS);
  }
  if (retryMs != null) {
    return clampCooldown(retryMs);
  }
  return DEFAULT_COOLDOWN_MS;
}

function clampCooldown(ms: number): number {
  if (!Number.isFinite(ms) || ms <= 0) {
    return MINUTE_COOLDOWN_MS;
  }
  return Math.min(ms, MAX_COOLDOWN_MS);
}

function quotaText(payload: unknown): string {
  try {
    return JSON.stringify(payload).toLowerCase();
  } catch {
    return "";
  }
}

function readRetryDelayMs(payload: unknown): number | null {
  const delay = findRetryDelay(payload);
  if (typeof delay === "number") {
    return delay > 0 ? Math.round(delay * 1000) : null;
  }
  if (typeof delay === "string") {
    const match = /^(\d+(?:\.\d+)?)s$/.exec(delay.trim());
    if (!match?.[1]) {
      return null;
    }
    const ms = Math.round(Number(match[1]) * 1000);
    return ms > 0 ? ms : null;
  }
  if (!delay || typeof delay !== "object") {
    return null;
  }
  const seconds = Reflect.get(delay, "seconds");
  const nanos = Reflect.get(delay, "nanos");
  const sec =
    typeof seconds === "number"
      ? seconds
      : typeof seconds === "string"
        ? Number(seconds)
        : 0;
  const nano = typeof nanos === "number" ? nanos : 0;
  const ms = sec * 1000 + nano / 1_000_000;
  return ms > 0 ? Math.round(ms) : null;
}

function findRetryDelay(value: unknown): unknown {
  if (!value || typeof value !== "object") {
    return null;
  }
  if (Reflect.has(value, "retryDelay")) {
    return Reflect.get(value, "retryDelay");
  }
  for (const child of Object.values(value)) {
    const found = findRetryDelay(child);
    if (found != null) {
      return found;
    }
  }
  return null;
}

function msUntilPacificMidnight(now: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  }).formatToParts(new Date(now));
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);
  const elapsed =
    pick("hour") * 3_600_000 + pick("minute") * 60_000 + pick("second") * 1000;
  const left = MAX_COOLDOWN_MS - elapsed;
  return left > 0 ? left : MAX_COOLDOWN_MS;
}

export function getGeminiReviewApiKey(): string | null {
  return readGeminiKey("review");
}

export function getGeminiPlateApiKey(): string | null {
  return readGeminiKey("plate");
}

export function getGeminiDictateApiKey(): string | null {
  return readGeminiKey("dictate");
}

export function getGeminiTextApiKey(): string | null {
  return readGeminiKey("text");
}

function geminiKeyRaw(
  purpose: GeminiPurpose,
  env: Record<string, string | undefined>,
): string | undefined {
  if (purpose === "plate") {
    return env.GEMINI_PLATE_API_KEY;
  }
  if (purpose === "dictate") {
    return env.GEMINI_DICTATE_API_KEY;
  }
  if (purpose === "text") {
    return env.GEMINI_TEXT_API_KEY;
  }
  return env.GEMINI_API_KEY;
}

export function isGeminiLimit(status: number, payload: unknown): boolean {
  if (status === 429) {
    return true;
  }
  if (!payload || typeof payload !== "object") {
    return false;
  }
  const error = Reflect.get(payload, "error");
  if (!error || typeof error !== "object") {
    return false;
  }
  return (
    Reflect.get(error, "status") === "RESOURCE_EXHAUSTED" ||
    Reflect.get(error, "code") === 429
  );
}

export function isGeminiTransient(status: number, payload: unknown): boolean {
  if (status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  if (!payload || typeof payload !== "object") {
    return false;
  }
  const error = Reflect.get(payload, "error");
  if (!error || typeof error !== "object") {
    return false;
  }
  const errorStatus = Reflect.get(error, "status");
  return errorStatus === "UNAVAILABLE" || errorStatus === "INTERNAL";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export type GeminiUserPart =
  { text: string } | { inlineData: { mimeType: string; data: string } };

function geminiFailureTags(
  payload: unknown,
  purpose: GeminiPurpose | undefined,
): Record<string, string> {
  const summary = summarizeGeminiFailure(payload);
  const tags: Record<string, string> = {
    subsystem: "gemini",
  };
  if (purpose) {
    tags.purpose = purpose;
  }
  if (summary && typeof summary === "object") {
    const record = summary as {
      finishReason?: unknown;
      usage?: unknown;
    };
    if (record.finishReason != null) {
      tags.finishReason = String(record.finishReason);
    }
    if (record.usage != null && typeof record.usage === "object") {
      const usage = record.usage as {
        promptTokenCount?: unknown;
        candidatesTokenCount?: unknown;
        totalTokenCount?: unknown;
      };
      if (usage.promptTokenCount != null) {
        tags.promptTokens = String(usage.promptTokenCount);
      }
      if (usage.candidatesTokenCount != null) {
        tags.candidateTokens = String(usage.candidatesTokenCount);
      }
      if (usage.totalTokenCount != null) {
        tags.totalTokens = String(usage.totalTokenCount);
      }
    }
  }
  return tags;
}

export type GeminiToolDeclaration = {
  name: string;
  description: string;
  parameters: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
  };
};

/** One turn. Model parts are echoed raw, including thought signatures. */
export type GeminiContent = {
  role: "user" | "model";
  parts: object[];
};

export type GeminiFunctionCall = {
  name: string;
  args: Record<string, unknown>;
};

export type GeminiModelTurn = {
  role: "model";
  parts: object[];
};

export type GeminiGenerateOptions = {
  keys: string[];
  system: string;
  parts: GeminiUserPart[];
  schema: object;
  temperature?: number;
  timeoutMs?: number;
  maxOutputTokens?: number;
  failedMessage: string;
  limitMessage?: string;
  model?: string;
  thinkingLevel?: "minimal" | "low" | "medium" | "high";
  purpose?: GeminiPurpose;
  signal?: AbortSignal;
  /** When set, replaces the single user turn built from `parts`. */
  contents?: GeminiContent[];
  tools?: GeminiToolDeclaration[];
  /** AUTO lets the model call tools. NONE, or no tools, forces the JSON schema. */
  toolMode?: "AUTO" | "NONE";
};

function toolsEnabled(options: GeminiGenerateOptions): boolean {
  return (options.tools?.length ?? 0) > 0 && options.toolMode !== "NONE";
}

function geminiGenerateBody(options: GeminiGenerateOptions): string {
  const calling = toolsEnabled(options);
  const generationConfig: Record<string, unknown> = {
    temperature: options.temperature,
    maxOutputTokens: options.maxOutputTokens,
    ...(options.thinkingLevel
      ? {
          thinkingConfig: {
            thinkingLevel: options.thinkingLevel.toUpperCase(),
          },
        }
      : {}),
  };
  if (!calling) {
    generationConfig.responseMimeType = "application/json";
    generationConfig.responseSchema = options.schema;
  }

  const body: Record<string, unknown> = {
    systemInstruction: {
      parts: [{ text: options.system }],
    },
    contents: options.contents ?? [
      {
        role: "user",
        parts: options.parts,
      },
    ],
    generationConfig,
  };
  if (calling && options.tools) {
    body.tools = [{ functionDeclarations: options.tools }];
    body.toolConfig = {
      functionCallingConfig: { mode: "AUTO" },
    };
  }
  if (options.purpose === "assistant") {
    body.safetySettings = [
      "HARM_CATEGORY_HARASSMENT",
      "HARM_CATEGORY_HATE_SPEECH",
      "HARM_CATEGORY_SEXUALLY_EXPLICIT",
      "HARM_CATEGORY_DANGEROUS_CONTENT",
    ].map((category) => ({ category, threshold: "BLOCK_NONE" }));
  }
  return JSON.stringify(body);
}

/** Request JSON for tests. Keys stay on the fetch, not in this body. */
export function geminiRequestBody(options: GeminiGenerateOptions): unknown {
  return JSON.parse(geminiGenerateBody(options));
}

async function fetchGemini(
  options: GeminiGenerateOptions,
  stream: boolean,
): Promise<Response> {
  const {
    keys,
    timeoutMs = 25_000,
    failedMessage,
    limitMessage,
    model: modelOverride,
    purpose,
    signal,
  } = options;
  if (keys.length === 0) {
    throw new ReviewError("NO_KEY", AI_REVIEW_NO_KEY);
  }

  const attempt = availableGeminiKeys(keys, Date.now());
  if (attempt.length === 0) {
    throw new ReviewError("LIMIT", limitMessage ?? failedMessage);
  }

  const modelName = modelOverride?.trim() || GEMINI_MODEL;
  const model = encodeURIComponent(modelName);
  const deadline = Date.now() + timeoutMs;
  const body = geminiGenerateBody(options);
  const method = stream ? "streamGenerateContent?alt=sse" : "generateContent";

  for (let index = 0; index < attempt.length; index += 1) {
    const key = attempt[index];
    if (!key) {
      continue;
    }
    if (signal?.aborted) {
      throw new DOMException("aborted", "AbortError");
    }

    for (let retry = 0; retry <= TRANSIENT_MAX_RETRIES; retry += 1) {
      if (signal?.aborted) {
        throw new DOMException("aborted", "AbortError");
      }
      const remainingMs = Math.max(1_000, deadline - Date.now());
      const timeoutSignal = AbortSignal.timeout(remainingMs);
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:${method}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key,
          },
          body,
          signal: signal
            ? AbortSignal.any([timeoutSignal, signal])
            : timeoutSignal,
        },
      );

      if (response.ok) {
        return response;
      }

      const payload: unknown = await response.json().catch(() => null);
      if (isGeminiLimit(response.status, payload)) {
        console.error("gemini request failed", response.status, payload);
        noteGeminiLimited(key, geminiCooldownUntil(payload, Date.now()));
        if (index < attempt.length - 1) {
          break;
        }
        throw new ReviewError("LIMIT", limitMessage ?? failedMessage);
      }

      const delayMs = TRANSIENT_BACKOFF_MS[retry] ?? 1_400;
      if (
        isGeminiTransient(response.status, payload) &&
        retry < TRANSIENT_MAX_RETRIES &&
        deadline - Date.now() > delayMs + MIN_RETRY_REMAINING_MS
      ) {
        await sleep(delayMs);
        continue;
      }

      console.error("gemini request failed", response.status, payload);
      captureServerError(new Error(`gemini http ${response.status}`), {
        subsystem: "gemini",
        status: String(response.status),
        model: modelName,
        ...(purpose ? { purpose } : {}),
      });
      throw new ReviewError("GEMINI", failedMessage);
    }
  }

  throw new ReviewError("LIMIT", limitMessage ?? failedMessage);
}

export async function generateGeminiJson(
  options: GeminiGenerateOptions,
): Promise<unknown> {
  const response = await fetchGemini(options, false);
  const payload: unknown = await response.json().catch(() => null);
  const text = readCandidateText(payload);
  if (!text) {
    const failure = summarizeGeminiFailure(payload);
    console.error("gemini empty candidate", failure);
    captureServerError(new Error("gemini empty candidate"), {
      ...geminiFailureTags(payload, options.purpose),
      reason: "empty_candidate",
    });
    throw new ReviewError("GEMINI", options.failedMessage);
  }

  try {
    return readJson(text);
  } catch {
    captureServerError(new Error("gemini invalid json"), {
      ...geminiFailureTags(payload, options.purpose),
      reason: "invalid_json",
    });
    throw new ReviewError("GEMINI", options.failedMessage);
  }
}

/** Opens the SSE body. Caller reads it; HTTP errors still throw before the body. */
export async function openGeminiTextStream(
  options: GeminiGenerateOptions,
): Promise<Response> {
  return fetchGemini(options, true);
}

export type GeminiTurn = {
  text: string | null;
  calls: GeminiFunctionCall[];
  modelTurn: GeminiModelTurn | null;
};

/**
 * One non-streaming turn. Function-call rounds omit the JSON schema so the
 * model can return `functionCall` parts. The model turn is raw and must be
 * sent back unchanged.
 */
export async function generateGeminiTurn(
  options: GeminiGenerateOptions,
): Promise<GeminiTurn> {
  const response = await fetchGemini(options, false);
  const payload: unknown = await response.json().catch(() => null);
  const calls = readGeminiFunctionCalls(payload);
  const modelTurn = readGeminiModelTurn(payload);
  const text = readCandidateText(payload);
  if (calls.length === 0 && !text) {
    const failure = summarizeGeminiFailure(payload);
    console.error("gemini empty candidate", failure);
    captureServerError(new Error("gemini empty candidate"), {
      ...geminiFailureTags(payload, options.purpose),
      reason: "empty_candidate",
    });
    throw new ReviewError("GEMINI", options.failedMessage);
  }
  return { text, calls, modelTurn };
}

function candidateParts(payload: unknown): Array<Record<string, unknown>> {
  if (!payload || typeof payload !== "object") {
    return [];
  }
  const candidates = Reflect.get(payload, "candidates");
  if (!Array.isArray(candidates)) {
    return [];
  }
  const first = candidates[0];
  if (!first || typeof first !== "object") {
    return [];
  }
  const content = Reflect.get(first, "content");
  if (!content || typeof content !== "object") {
    return [];
  }
  const parts = Reflect.get(content, "parts");
  if (!Array.isArray(parts)) {
    return [];
  }
  return parts.filter(
    (part): part is Record<string, unknown> =>
      part != null && typeof part === "object" && !Array.isArray(part),
  );
}

export function readGeminiFunctionCalls(
  payload: unknown,
): GeminiFunctionCall[] {
  const calls: GeminiFunctionCall[] = [];
  for (const part of candidateParts(payload)) {
    if (part.thought === true) {
      continue;
    }
    const call = part.functionCall;
    if (!call || typeof call !== "object" || Array.isArray(call)) {
      continue;
    }
    const name = Reflect.get(call, "name");
    if (typeof name !== "string" || name.length === 0) {
      continue;
    }
    calls.push({ name, args: readCallArgs(Reflect.get(call, "args")) });
  }
  return calls;
}

export function readGeminiModelTurn(payload: unknown): GeminiModelTurn | null {
  const parts = candidateParts(payload);
  if (parts.length === 0) {
    return null;
  }
  return { role: "model", parts };
}

function readCallArgs(value: unknown): Record<string, unknown> {
  if (typeof value === "string") {
    try {
      return readCallArgs(JSON.parse(value));
    } catch {
      return {};
    }
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value as Record<string, unknown>;
}

export async function writeReview(
  brief: ReviewBrief,
  previous: StoredReview | null = null,
): Promise<ReviewText> {
  const keys = readGeminiKeys("review");
  if (keys.length === 0) {
    throw new ReviewError("NO_KEY", AI_REVIEW_NO_KEY);
  }

  const payload = await generateGeminiJson({
    keys,
    system: REVIEW_SYSTEM_PROMPT,
    parts: [
      { text: REVIEW_USER_LEAD },
      { text: JSON.stringify(reviewPromptPayload(brief, previous)) },
    ],
    schema: RESPONSE_SCHEMA,
    temperature: 0.75,
    timeoutMs: 55_000,
    maxOutputTokens: 24_576,
    failedMessage: AI_REVIEW_FAILED,
    limitMessage: AI_REVIEW_LIMIT,
    model: GEMINI_MODEL,
    thinkingLevel: "medium",
    purpose: "review",
  });

  const parsed = reviewTextSchema.safeParse(payload);
  if (!parsed.success) {
    captureServerError(new Error("gemini review schema"), {
      subsystem: "gemini",
      purpose: "review",
      reason: "zod",
    });
    throw new ReviewError("GEMINI", AI_REVIEW_FAILED);
  }

  return {
    headline: parsed.data.headline,
    observations: parsed.data.observations.slice(0, REVIEW_OBSERVATION_MAX),
    watch: parsed.data.watch.slice(0, REVIEW_WATCH_MAX),
  };
}

function summarizeGeminiFailure(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return payload;
  }

  const record = payload as {
    promptFeedback?: unknown;
    usageMetadata?: unknown;
    candidates?: Array<{
      finishReason?: unknown;
      safetyRatings?: unknown;
    }>;
  };
  return {
    finishReason: record.candidates?.[0]?.finishReason ?? null,
    promptFeedback: record.promptFeedback ?? null,
    usage: record.usageMetadata ?? null,
    safetyRatings: record.candidates?.[0]?.safetyRatings ?? null,
  };
}

function readCandidateText(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const record = payload as {
    candidates?: Array<{
      finishReason?: unknown;
      content?: { parts?: Array<{ text?: unknown; thought?: unknown }> };
    }>;
  };
  const candidate = record.candidates?.[0];
  if (!candidate) {
    return null;
  }
  if (candidate.finishReason === "SAFETY") {
    return null;
  }

  const parts = candidate.content?.parts ?? [];
  const chunks = parts.flatMap((part) => {
    if (part.thought === true) {
      return [];
    }
    return typeof part.text === "string" && part.text.trim() !== ""
      ? [part.text]
      : [];
  });
  if (chunks.length === 0) {
    return null;
  }

  return chunks.join("");
}

function readJson(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start < 0 || end <= start) {
      throw new ReviewError("GEMINI", AI_REVIEW_FAILED);
    }
    return JSON.parse(trimmed.slice(start, end + 1));
  }
}
