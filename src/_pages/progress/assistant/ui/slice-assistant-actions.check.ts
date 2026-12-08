import { sliceAssistantActions } from "./slice-assistant-actions";

function assert(condition: boolean, label: string) {
  if (!condition) {
    throw new Error(label);
  }
}

const first = { id: "a", actions: [{ id: "log" }] };
const second = { id: "b", actions: [{ id: "log" }] };
const cache = new Map();
const state = { "a:log": { status: "pending" as const } };
const hidden = { "b:log": true as const };

const firstSlice = sliceAssistantActions(cache, first, state, hidden);
const secondSlice = sliceAssistantActions(cache, second, state, hidden);
const again = sliceAssistantActions(
  cache,
  first,
  { ...state, "b:log": { status: "done" } },
  hidden,
);
const edited = sliceAssistantActions(
  cache,
  first,
  { ...state, "a:log": { status: "done", message: "Готово" } },
  hidden,
);

assert(again === firstSlice, "untouched turn keeps its action slice");
assert(again.state["a:log"]?.status === "pending", "pending card stays");
assert(secondSlice.hidden["b:log"] === true, "hidden card stays on its turn");
assert(
  firstSlice.hidden["b:log"] == null,
  "slice does not include another turn",
);
assert(edited !== firstSlice, "edited turn gets a new slice");
assert(
  edited.state["a:log"]?.message === "Готово",
  "edited message is visible",
);

console.log("assistant action slice ok");
