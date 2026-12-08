export type AssistantActionSliceState = {
  status: "pending" | "done" | "error";
  message?: string;
};

type ActionSlice = {
  keys: string;
  state: Record<string, AssistantActionSliceState>;
  hidden: Record<string, true>;
};

const EMPTY_SLICE: ActionSlice = { keys: "", state: {}, hidden: {} };

export type AssistantActionSlice = ActionSlice;

/** Keep a stable action slice for a turn whose own cards did not change. */
export function sliceAssistantActions(
  cache: Map<string, ActionSlice>,
  turn: { id: string; actions?: readonly { id: string }[] },
  actionState: Record<string, AssistantActionSliceState>,
  hiddenActions: Record<string, true>,
): ActionSlice {
  const actions = turn.actions;
  if (!actions || actions.length === 0) {
    return EMPTY_SLICE;
  }
  const parts: string[] = [];
  const state: Record<string, AssistantActionSliceState> = {};
  const hidden: Record<string, true> = {};
  for (const action of actions) {
    const key = `${turn.id}:${action.id}`;
    const current = actionState[key];
    const hiddenCard = hiddenActions[key];
    parts.push(
      key,
      current?.status ?? "",
      current?.message ?? "",
      hiddenCard ? "1" : "0",
    );
    if (current) {
      state[key] = current;
    }
    if (hiddenCard) {
      hidden[key] = true;
    }
  }
  const keys = parts.join("\n");
  const previous = cache.get(turn.id);
  if (previous && previous.keys === keys) {
    return previous;
  }
  const next = { keys, state, hidden };
  cache.set(turn.id, next);
  return next;
}
