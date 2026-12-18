import { ReviewError } from "./errors";
import { readGeminiSseDeltas, textDeltaFromGeminiEvent } from "./gemini-stream";

function assertEqual(actual: unknown, expected: unknown, label: string) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

function assert(condition: boolean, label: string) {
  if (!condition) {
    throw new Error(label);
  }
}

function event(text: string, thought = false): string {
  return `data: ${JSON.stringify({
    candidates: [
      {
        content: {
          parts: [{ text, ...(thought ? { thought: true } : {}) }],
        },
      },
    ],
  })}\n\n`;
}

function streamFrom(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  let index = 0;
  return new ReadableStream({
    pull(controller) {
      if (index >= chunks.length) {
        controller.close();
        return;
      }
      const chunk = chunks[index];
      index += 1;
      if (chunk == null) {
        controller.close();
        return;
      }
      controller.enqueue(encoder.encode(chunk));
    },
  });
}

assertEqual(
  textDeltaFromGeminiEvent(
    {
      candidates: [
        {
          content: {
            parts: [{ text: "скрыто", thought: true }, { text: '{"ans' }],
          },
        },
      ],
    },
    "fail",
  ),
  '{"ans',
  "thought text is skipped",
);

let blocked = false;
try {
  textDeltaFromGeminiEvent(
    { candidates: [{ finishReason: "SAFETY", content: { parts: [] } }] },
    "Не получилось",
  );
} catch (error) {
  blocked = error instanceof ReviewError && error.code === "GEMINI";
}
assert(blocked, "an empty safety finish is not an answer");
assertEqual(
  textDeltaFromGeminiEvent(
    {
      candidates: [
        {
          finishReason: "SAFETY",
          content: { parts: [{ text: '{"answer":"витамин С из перца"}' }] },
        },
      ],
    },
    "Не получилось",
  ),
  '{"answer":"витамин С из перца"}',
  "a nutrition answer still comes through",
);

export default (async () => {
  const sse = `${event("думаю", true)}${event('{"answer":"раз')}${event(' два"}')}`;
  const mid = Math.floor(sse.length / 2);
  const deltas: string[] = [];
  for await (const delta of readGeminiSseDeltas(
    streamFrom([sse.slice(0, mid), sse.slice(mid)]),
    "fail",
  )) {
    deltas.push(delta);
  }
  assertEqual(
    deltas.join(""),
    '{"answer":"раз два"}',
    "sse chunks concatenate",
  );
  console.log("gemini stream ok");
})();
