import { type GeminiContent, generateGeminiTurn } from "../gemini";
import { ASSISTANT_RESPONSE_SCHEMA } from "./actions-public";
import { ASSISTANT_FAILED, ASSISTANT_LIMIT } from "./copy";
import { ASSISTANT_FINAL_NUDGE, ASSISTANT_SYSTEM } from "./prompt";
import { ASSISTANT_TOOL_DECLARATIONS, runAssistantTool } from "./tool-defs";

const MAX_TOOL_ROUNDS = 3;
const TOOL_BUDGET_MS = 40_000;
const TOOL_ROUND_MS = 22_000;

export async function collectAssistantTools(input: {
  userId: string;
  keys: string[];
  contents: GeminiContent[];
  signal?: AbortSignal;
}): Promise<GeminiContent[]> {
  const started = Date.now();
  let contents = input.contents;

  for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
    if (input.signal?.aborted) {
      throw new DOMException("aborted", "AbortError");
    }
    const left = TOOL_BUDGET_MS - (Date.now() - started);
    if (left < 8_000) {
      break;
    }

    const turn = await generateGeminiTurn({
      keys: input.keys,
      system: ASSISTANT_SYSTEM,
      parts: [],
      contents,
      tools: ASSISTANT_TOOL_DECLARATIONS,
      toolMode: "AUTO",
      schema: ASSISTANT_RESPONSE_SCHEMA,
      temperature: 0.2,
      timeoutMs: Math.min(TOOL_ROUND_MS, left),
      maxOutputTokens: 8_192,
      failedMessage: ASSISTANT_FAILED,
      limitMessage: ASSISTANT_LIMIT,
      thinkingLevel: "high",
      purpose: "assistant",
      signal: input.signal,
    });

    if (turn.calls.length === 0 || !turn.modelTurn) {
      break;
    }

    const responses = await Promise.all(
      turn.calls.map(async (call) => ({
        functionResponse: {
          name: call.name,
          response: await runAssistantTool(input.userId, call.name, call.args),
        },
      })),
    );
    contents = [
      ...contents,
      turn.modelTurn,
      { role: "user", parts: responses },
    ];
  }

  return [
    ...contents,
    { role: "user", parts: [{ text: ASSISTANT_FINAL_NUDGE }] },
  ];
}
