import { ASSISTANT_FAILED } from "./copy";
import { consumeAssistantStream } from "./request";
import {
  type AssistantStreamEvent,
  createAssistantSseParser,
  encodeAssistantStreamEvent,
  takeAssistantResult,
} from "./stream-events";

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

function parseAll(raw: string): AssistantStreamEvent[] {
  const parser = createAssistantSseParser();
  const mid = Math.max(1, Math.floor(raw.length / 2));
  return [
    ...parser.push(raw.slice(0, mid)),
    ...parser.push(raw.slice(mid)),
    ...parser.finish(),
  ];
}

const done = encodeAssistantStreamEvent({
  type: "done",
  answer: "Белок закрыт.",
  remaining: 29,
  actions: [],
});
const delta = encodeAssistantStreamEvent({ type: "delta", text: "Белок " });
const deltaTail = encodeAssistantStreamEvent({
  type: "delta",
  text: "закрыт.",
});
const failure = encodeAssistantStreamEvent({
  type: "error",
  message: "Лимит вопросов на сегодня.",
});

const parsed = parseAll(`: keep-alive\n\n${delta}${deltaTail}${done}`);
assertEqual(
  parsed.map((event) => event.type),
  ["delta", "delta", "done"],
  "comments ignored, events survive a split",
);
assertEqual(
  takeAssistantResult(parsed),
  { answer: "Белок закрыт.", remaining: 29, actions: [] },
  "done is the answer",
);

let partial = "";
try {
  takeAssistantResult([
    { type: "delta", text: "Белок" },
    { type: "error", message: "Лимит вопросов на сегодня." },
  ]);
  throw new Error("error event should not resolve");
} catch (error) {
  partial = error instanceof Error ? error.message : "";
}
assertEqual(partial, "Лимит вопросов на сегодня.", "error text");
assert(partial !== "Белок", "error is not the partial answer");

let dropped = "";
try {
  takeAssistantResult([{ type: "delta", text: "Белок" }]);
  throw new Error("missing done should not resolve");
} catch (error) {
  dropped = error instanceof Error ? error.message : "";
}
assertEqual(dropped, ASSISTANT_FAILED, "stream without done fails");

export default (async () => {
  let seen = "";
  const result = await consumeAssistantStream(
    streamFrom([delta.slice(0, 8), delta.slice(8) + deltaTail + done]),
    (text) => {
      seen += text;
    },
  );
  assertEqual(seen, "Белок закрыт.", "client shows deltas");
  assertEqual(result.answer, "Белок закрыт.", "client keeps the done answer");
  assertEqual(result.remaining, 29, "remaining arrives with done");

  seen = "";
  let failed = "";
  try {
    await consumeAssistantStream(streamFrom([delta, failure]), (text) => {
      seen += text;
    });
    throw new Error("failed stream should throw");
  } catch (error) {
    failed = error instanceof Error ? error.message : "";
  }
  assertEqual(seen, "Белок ", "delta was visible before the failure");
  assertEqual(failed, "Лимит вопросов на сегодня.", "failure message");
  assert(failed !== seen, "failure does not look like the answer");

  console.log("assistant stream ok");
})();
