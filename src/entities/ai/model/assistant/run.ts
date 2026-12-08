import { z } from "zod";
import { getUserCalendarToday } from "@/entities/day/@x/ai/index.server";
import { AI_REVIEW_NO_KEY } from "@/shared/lib/core";
import { captureServerError } from "@/shared/lib/monitoring";
import { ReviewError } from "../errors";
import {
  type GeminiContent,
  type GeminiGenerateOptions,
  generateGeminiJson,
  openGeminiTextStream,
  readGeminiKeys,
} from "../gemini";
import { readGeminiSseDeltas } from "../gemini-stream";
import { refundAiSlot, takeAiSlot } from "../quota";
import { wrapUserInput } from "../user-input";
import { resolveAssistantActions } from "./actions";
import {
  ASSISTANT_RESPONSE_SCHEMA,
  type AssistantActionCard,
  readModelActionsFromAnswer,
} from "./actions-public";
import {
  AnswerJsonError,
  createAnswerJsonReader,
  readAnswerField,
} from "./answer-json";
import { ASSISTANT_EMPTY, ASSISTANT_FAILED, ASSISTANT_LIMIT } from "./copy";
import {
  ASSISTANT_ANSWER_MAX,
  ASSISTANT_HISTORY_TURNS,
  ASSISTANT_MESSAGE_MAX,
} from "./limits";
import { ASSISTANT_SYSTEM } from "./prompt";
import { encodeAssistantStreamEvent } from "./stream-events";
import { collectAssistantTools } from "./tool-loop";
import { readAssistantProfile } from "./tools";

const answerSchema = z.object({
  answer: z.string().trim().min(1),
});

export type AssistantTurn = {
  role: "user" | "assistant";
  text: string;
};

type AssistantInputs = {
  keys: string[];
  contents: GeminiContent[];
  remaining: number | null;
};

export type OpenedAssistant = {
  userId: string;
  remaining: number | null;
  gemini: Response;
  signal: AbortSignal;
};

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

async function loadAssistantInputs(
  userId: string,
  message: string,
  history: AssistantTurn[],
  signal?: AbortSignal,
): Promise<AssistantInputs> {
  const trimmed = message.trim().slice(0, ASSISTANT_MESSAGE_MAX);
  if (trimmed.length < 2) {
    throw new ReviewError("EMPTY", ASSISTANT_EMPTY);
  }

  const keys = readGeminiKeys("assistant");
  if (keys.length === 0) {
    throw new ReviewError("NO_KEY", AI_REVIEW_NO_KEY);
  }
  if (signal?.aborted) {
    throw new DOMException("aborted", "AbortError");
  }

  const slot = await takeAiSlot(userId, "assistant");
  try {
    if (signal?.aborted) {
      throw new DOMException("aborted", "AbortError");
    }
    const contents = await collectAssistantTools({
      userId,
      keys,
      contents: await assistantContents(userId, trimmed, history),
      signal,
    });
    return { keys, contents, remaining: slot.remaining };
  } catch (error) {
    await refundAiSlot(userId, "assistant");
    throw error;
  }
}

function geminiOptions(
  inputs: AssistantInputs,
  signal?: AbortSignal,
): GeminiGenerateOptions {
  return {
    keys: inputs.keys,
    system: ASSISTANT_SYSTEM,
    parts: [],
    contents: inputs.contents,
    schema: ASSISTANT_RESPONSE_SCHEMA,
    toolMode: "NONE",
    temperature: 0.7,
    timeoutMs: 40_000,
    maxOutputTokens: 16_384,
    failedMessage: ASSISTANT_FAILED,
    limitMessage: ASSISTANT_LIMIT,
    thinkingLevel: "high",
    purpose: "assistant",
    signal,
  };
}

export async function runAssistant(
  userId: string,
  message: string,
  history: AssistantTurn[] = [],
): Promise<{ answer: string; remaining: number | null }> {
  const inputs = await loadAssistantInputs(userId, message, history);
  try {
    const payload = await generateGeminiJson(geminiOptions(inputs));
    const parsed = answerSchema.safeParse(payload);
    if (!parsed.success) {
      throw new ReviewError("GEMINI", ASSISTANT_FAILED);
    }
    return {
      answer: parsed.data.answer.slice(0, ASSISTANT_ANSWER_MAX),
      remaining: inputs.remaining,
    };
  } catch (error) {
    await refundAiSlot(userId, "assistant");
    throw error;
  }
}

/**
 * Takes the daily slot and opens Gemini. HTTP failures throw here, before
 * any SSE bytes, so the route can still answer with the usual JSON error.
 */
export async function openAssistantAnswer(
  userId: string,
  message: string,
  history: AssistantTurn[],
  signal: AbortSignal,
): Promise<OpenedAssistant> {
  const inputs = await loadAssistantInputs(userId, message, history, signal);
  try {
    const gemini = await openGeminiTextStream(geminiOptions(inputs, signal));
    return {
      userId,
      remaining: inputs.remaining,
      gemini,
      signal,
    };
  } catch (error) {
    await refundAiSlot(userId, "assistant");
    throw error;
  }
}

export function assistantEventStream(
  opened: OpenedAssistant,
  abort: AbortController,
  onSettled: (ok: boolean) => void,
): ReadableStream<Uint8Array> {
  const iterator = assistantEvents(opened, onSettled);
  let pending = false;
  let cancelled = false;
  return new ReadableStream({
    async pull(controller) {
      pending = true;
      try {
        const next = await iterator.next();
        if (cancelled) {
          return;
        }
        if (next.done) {
          controller.close();
          return;
        }
        controller.enqueue(next.value);
      } catch (error) {
        if (!cancelled) {
          controller.error(error);
        }
      } finally {
        pending = false;
        if (cancelled) {
          void iterator.return(undefined);
        }
      }
    },
    cancel() {
      cancelled = true;
      abort.abort();
      if (!pending) {
        void iterator.return(undefined);
      }
    },
  });
}

async function* assistantEvents(
  opened: OpenedAssistant,
  onSettled: (ok: boolean) => void,
): AsyncGenerator<Uint8Array> {
  const encoder = new TextEncoder();
  let committed = false;
  let closed = false;

  const refund = async () => {
    if (closed) {
      return;
    }
    closed = true;
    try {
      await refundAiSlot(opened.userId, "assistant");
    } catch (error) {
      console.error(error);
    }
  };

  try {
    if (!opened.gemini.body) {
      throw new ReviewError("GEMINI", ASSISTANT_FAILED);
    }
    const reader = createAnswerJsonReader();
    let shown = "";
    for await (const chunk of readGeminiSseDeltas(
      opened.gemini.body,
      ASSISTANT_FAILED,
    )) {
      if (opened.signal.aborted) {
        throw new DOMException("aborted", "AbortError");
      }
      let delta = "";
      try {
        delta = reader.push(chunk);
      } catch (error) {
        if (error instanceof AnswerJsonError) {
          throw new ReviewError("GEMINI", ASSISTANT_FAILED);
        }
        throw error;
      }
      if (delta.length === 0) {
        continue;
      }
      const room = ASSISTANT_ANSWER_MAX - shown.length;
      if (room <= 0) {
        continue;
      }
      const piece = delta.slice(0, room);
      shown += piece;
      yield encoder.encode(
        encodeAssistantStreamEvent({ type: "delta", text: piece }),
      );
    }
    if (opened.signal.aborted) {
      throw new DOMException("aborted", "AbortError");
    }

    let answer = "";
    let actions: AssistantActionCard[] = [];
    try {
      if (!reader.isDone()) {
        throw new AnswerJsonError();
      }
      const raw = reader.rawText();
      answer = readAnswerField(raw).slice(0, ASSISTANT_ANSWER_MAX);
      actions = await resolveAssistantActions(
        opened.userId,
        readModelActionsFromAnswer(raw),
      ).catch((error: unknown) => {
        console.error(error);
        captureServerError(error, {
          subsystem: "gemini",
          purpose: "assistant",
          reason: "actions",
        });
        return [];
      });
    } catch (error) {
      if (error instanceof AnswerJsonError) {
        captureServerError(new Error("gemini invalid json"), {
          subsystem: "gemini",
          purpose: "assistant",
          reason: "invalid_json",
        });
        throw new ReviewError("GEMINI", ASSISTANT_FAILED);
      }
      throw error;
    }

    committed = true;
    closed = true;
    yield encoder.encode(
      encodeAssistantStreamEvent({
        type: "done",
        answer,
        remaining: opened.remaining,
        actions,
      }),
    );
    try {
      onSettled(true);
    } catch (error) {
      console.error(error);
    }
  } catch (error) {
    if (committed) {
      return;
    }
    if (!closed) {
      await refund();
    }
    if (opened.signal.aborted || isAbortError(error)) {
      return;
    }
    if (!(error instanceof ReviewError)) {
      console.error(error);
      captureServerError(error, {
        subsystem: "gemini",
        purpose: "assistant",
      });
    }
    onSettled(false);
    const message =
      error instanceof ReviewError ? error.message : ASSISTANT_FAILED;
    yield encoder.encode(
      encodeAssistantStreamEvent({ type: "error", message }),
    );
  } finally {
    if (!closed) {
      await refund();
    }
  }
}

async function assistantContents(
  userId: string,
  trimmed: string,
  history: AssistantTurn[],
): Promise<GeminiContent[]> {
  const [profile, today] = await Promise.all([
    readAssistantProfile(userId),
    getUserCalendarToday(userId),
  ]);

  return [
    {
      role: "user",
      parts: [
        ...historyParts(history),
        { text: wrapUserInput(trimmed) },
        {
          text: JSON.stringify({
            today,
            profile: profile
              ? {
                  sex: profile.sex,
                  goal: profile.goal,
                  goal_pace: profile.goal_pace,
                  training_age: profile.training_age,
                  height_cm: profile.height_cm,
                  birth_year: profile.birth_year,
                  activity_level: profile.activity_level,
                  rest_targets: {
                    protein: profile.rest_protein,
                    fat: profile.rest_fat,
                    carbs: profile.rest_carbs,
                  },
                  training_targets: {
                    protein: profile.training_protein,
                    fat: profile.training_fat,
                    carbs: profile.training_carbs,
                  },
                }
              : null,
          }),
        },
      ],
    },
  ];
}

function historyParts(history: AssistantTurn[]): Array<{ text: string }> {
  return history.slice(-ASSISTANT_HISTORY_TURNS).flatMap((turn) => {
    const text = turn.text.trim().slice(0, ASSISTANT_ANSWER_MAX);
    if (text.length === 0) {
      return [];
    }
    const label = turn.role === "assistant" ? "Ответ" : "Вопрос";
    return [{ text: `${label}:\n${wrapUserInput(text)}` }];
  });
}
