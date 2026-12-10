import {
  parseStoredAssistantThread,
  serializeAssistantThread,
} from "./thread-storage";

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) {
    throw new Error(`${label}: got ${left}, expected ${right}`);
  }
}

const raw = serializeAssistantThread({
  turns: [
    { id: "u", role: "user", text: "Как белок?" },
    { id: "a", role: "assistant", text: "Нормально." },
    { id: "empty", role: "assistant", text: "   " },
  ],
  actionState: { "a:1": { status: "done", message: "Записал" } },
  hidden: {},
});

assertEqual(
  parseStoredAssistantThread(raw).turns.map((turn) => turn.text),
  ["Как белок?", "Нормально."],
  "drops blank turns",
);
assertEqual(
  parseStoredAssistantThread(raw).actionState["a:1"]?.status,
  "done",
  "keeps a finished card",
);
assertEqual(
  parseStoredAssistantThread('{"turns":[{"id":"x","role":"nope","text":"a"}]}')
    .turns,
  [],
  "rejects a bad role",
);
assertEqual(parseStoredAssistantThread(null).turns, [], "empty storage");
assertEqual(parseStoredAssistantThread("{").turns, [], "broken json");

console.log("assistant thread storage ok");
