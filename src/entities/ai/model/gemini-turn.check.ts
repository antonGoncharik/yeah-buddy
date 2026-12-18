import { geminiRequestBody, readGeminiFunctionCalls } from "./gemini";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function pick(value: unknown, path: string[]): unknown {
  let current = value;
  for (const key of path) {
    if (!current || typeof current !== "object" || !(key in current)) {
      return null;
    }
    current = Reflect.get(current, key);
  }
  return current ?? null;
}

const base = {
  keys: ["secret"],
  system: "system",
  parts: [{ text: "вопрос" }],
  schema: { type: "object" },
  thinkingLevel: "high" as const,
  failedMessage: "Не получилось ответить. Попробуй позже.",
};

const jsonBody = geminiRequestBody(base);
assertEqual(
  pick(jsonBody, ["generationConfig", "responseMimeType"]),
  "application/json",
  "json turn keeps the schema",
);
assertEqual(
  pick(jsonBody, ["generationConfig", "thinkingConfig", "thinkingLevel"]),
  "HIGH",
  "thinking stays high",
);
assertEqual(pick(jsonBody, ["tools"]), null, "json turn has no tools");
assertEqual(
  pick(jsonBody, ["safetySettings"]),
  null,
  "other turns keep the default filter",
);
const assistantBody = geminiRequestBody({ ...base, purpose: "assistant" });
assertEqual(
  pick(assistantBody, ["safetySettings"]),
  [
    {
      category: "HARM_CATEGORY_HARASSMENT",
      threshold: "BLOCK_NONE",
    },
    {
      category: "HARM_CATEGORY_HATE_SPEECH",
      threshold: "BLOCK_NONE",
    },
    {
      category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
      threshold: "BLOCK_NONE",
    },
    {
      category: "HARM_CATEGORY_DANGEROUS_CONTENT",
      threshold: "BLOCK_NONE",
    },
  ],
  "ask does not block ordinary nutrition",
);
assertEqual(
  JSON.stringify(jsonBody).includes("secret"),
  false,
  "key stays off the body",
);

const toolBody = geminiRequestBody({
  ...base,
  parts: [],
  contents: [{ role: "user", parts: [{ text: "вопрос" }] }],
  tools: [
    {
      name: "read_history",
      description: "Дневник",
      parameters: { type: "object", properties: {} },
    },
  ],
  toolMode: "AUTO",
});
assertEqual(
  pick(toolBody, ["tools", "0", "functionDeclarations", "0", "name"]),
  "read_history",
  "tool turn declares the function",
);
assertEqual(
  pick(toolBody, ["generationConfig", "responseMimeType"]),
  null,
  "tool turn skips the json schema",
);
assertEqual(
  pick(toolBody, ["generationConfig", "thinkingConfig", "thinkingLevel"]),
  "HIGH",
  "tool turn keeps high thinking",
);

const calls = readGeminiFunctionCalls({
  candidates: [
    {
      content: {
        role: "model",
        parts: [
          { thought: true, text: "думаю" },
          {
            functionCall: { name: "read_history", args: '{"days":14}' },
            thoughtSignature: "sig",
          },
        ],
      },
    },
  ],
});
assertEqual(
  calls,
  [{ name: "read_history", args: { days: 14 } }],
  "thoughts are skipped and string args parse",
);

console.log("gemini turn ok");
