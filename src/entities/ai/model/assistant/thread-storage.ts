import type { AssistantActionCard } from "./actions-public";
import { assistantActionSchema } from "./actions-public";

export const ASSISTANT_THREAD_STORAGE_KEY = "yeah-buddy.assistant.thread";

export type StoredAssistantTurn = {
  id: string;
  role: "user" | "assistant";
  text: string;
  actions?: AssistantActionCard[];
};

export type StoredAssistantActionState = {
  status: "done" | "error";
  message?: string;
};

export type StoredAssistantThread = {
  turns: StoredAssistantTurn[];
  actionState: Record<string, StoredAssistantActionState>;
  hidden: Record<string, true>;
};

const EMPTY: StoredAssistantThread = {
  turns: [],
  actionState: {},
  hidden: {},
};

export function serializeAssistantThread(
  thread: StoredAssistantThread,
): string {
  return JSON.stringify({
    turns: thread.turns.filter((turn) => turn.text.trim().length > 0),
    actionState: thread.actionState,
    hidden: thread.hidden,
  });
}

export function parseStoredAssistantThread(
  raw: string | null,
): StoredAssistantThread {
  if (!raw) {
    return EMPTY;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return EMPTY;
  }
  if (!isRecord(parsed) || !Array.isArray(parsed.turns)) {
    return EMPTY;
  }
  const turns: StoredAssistantTurn[] = [];
  for (const item of parsed.turns) {
    const turn = readTurn(item);
    if (turn) {
      turns.push(turn);
    }
  }
  return {
    turns,
    actionState: readActionState(parsed.actionState),
    hidden: readHidden(parsed.hidden),
  };
}

function readTurn(value: unknown): StoredAssistantTurn | null {
  if (!isRecord(value)) {
    return null;
  }
  if (typeof value.id !== "string" || typeof value.text !== "string") {
    return null;
  }
  if (value.role !== "user" && value.role !== "assistant") {
    return null;
  }
  if (value.text.trim().length === 0) {
    return null;
  }
  const actions = readActions(value.actions);
  return {
    id: value.id,
    role: value.role,
    text: value.text,
    ...(actions ? { actions } : {}),
  };
}

function readActions(value: unknown): AssistantActionCard[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const cards: AssistantActionCard[] = [];
  for (const item of value) {
    if (!isRecord(item)) {
      continue;
    }
    if (
      typeof item.id !== "string" ||
      typeof item.title !== "string" ||
      typeof item.detail !== "string" ||
      typeof item.confirmLabel !== "string"
    ) {
      continue;
    }
    const payload = assistantActionSchema.safeParse(item.payload);
    if (!payload.success) {
      continue;
    }
    cards.push({
      id: item.id,
      title: item.title,
      detail: item.detail,
      confirmLabel: item.confirmLabel,
      payload: payload.data,
    });
  }
  return cards.length > 0 ? cards : undefined;
}

function readActionState(
  value: unknown,
): Record<string, StoredAssistantActionState> {
  if (!isRecord(value)) {
    return {};
  }
  const state: Record<string, StoredAssistantActionState> = {};
  for (const [key, item] of Object.entries(value)) {
    if (!isRecord(item)) {
      continue;
    }
    if (item.status !== "done" && item.status !== "error") {
      continue;
    }
    state[key] = {
      status: item.status,
      ...(typeof item.message === "string" ? { message: item.message } : {}),
    };
  }
  return state;
}

function readHidden(value: unknown): Record<string, true> {
  if (!isRecord(value)) {
    return {};
  }
  const hidden: Record<string, true> = {};
  for (const [key, item] of Object.entries(value)) {
    if (item === true) {
      hidden[key] = true;
    }
  }
  return hidden;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
