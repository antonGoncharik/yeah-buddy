"use client";

import { useEffect, useRef, useState } from "react";
import {
  ASSISTANT_HISTORY_TURNS,
  type AssistantActionCard,
  confirmAssistantAction,
  requestAssistantReply,
} from "@/entities/ai";
import { ApiError } from "@/shared/api";
import { LOAD_FAILED } from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import { AssistantComposer } from "./assistant-composer";
import {
  type AssistantActionState,
  AssistantThread,
  type AssistantTurnModel,
} from "./assistant-turn";

function turnId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function AssistantScreen() {
  const [turns, setTurns] = useState<AssistantTurnModel[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [actionState, setActionState] = useState<
    Record<string, AssistantActionState>
  >({});
  const [hiddenActions, setHiddenActions] = useState<Record<string, true>>({});
  const endRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const busyRef = useRef(false);
  const confirmingRef = useRef(new Set<string>());
  const writing = turns.some((turn) => turn.pending && turn.text.length > 0);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  function followReply() {
    requestAnimationFrame(() => {
      endRef.current?.scrollIntoView({ block: "nearest" });
    });
  }

  async function ask(text: string, clearDraft: () => void): Promise<boolean> {
    const trimmed = text.trim();
    if (busyRef.current || trimmed.length < 2) {
      return false;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    const history = turns
      .filter((turn) => !turn.pending && turn.text.trim().length > 0)
      .slice(-ASSISTANT_HISTORY_TURNS)
      .map((turn) => ({ role: turn.role, text: turn.text }));
    let opened = false;
    let sent = false;
    let userTurn = "";
    let assistantTurn = "";
    const dropOpen = () => {
      if (!opened) {
        return;
      }
      setTurns((current) =>
        current.filter(
          (turn) => turn.id !== userTurn && turn.id !== assistantTurn,
        ),
      );
    };
    try {
      const result = await requestAssistantReply(
        { message: trimmed, history },
        {
          signal: controller.signal,
          onOpen() {
            opened = true;
            userTurn = turnId();
            assistantTurn = turnId();
            setTurns((current) => [
              ...current,
              { id: userTurn, role: "user", text: trimmed },
              { id: assistantTurn, role: "assistant", text: "", pending: true },
            ]);
            followReply();
          },
          onDelta(delta) {
            setTurns((current) =>
              current.map((turn) =>
                turn.id === assistantTurn
                  ? { ...turn, text: turn.text + delta }
                  : turn,
              ),
            );
            followReply();
          },
        },
      );
      setTurns((current) =>
        current.map((turn) =>
          turn.id === assistantTurn
            ? {
                ...turn,
                text: result.answer,
                pending: false,
                actions: result.actions,
              }
            : turn,
        ),
      );
      setRemaining(result.remaining);
      clearDraft();
      sent = true;
    } catch (caught) {
      if (
        controller.signal.aborted ||
        (caught instanceof Error && caught.name === "AbortError")
      ) {
        dropOpen();
        return false;
      }
      dropOpen();
      if (caught instanceof ApiError && typeof caught.message === "string") {
        setError(caught.message);
      } else {
        setError(caught instanceof Error ? caught.message : LOAD_FAILED);
      }
    } finally {
      if (abortRef.current === controller) {
        busyRef.current = false;
        setBusy(false);
      }
    }
    return sent;
  }

  function dismissCard(key: string) {
    const current = actionState[key];
    if (current?.status === "pending" || current?.status === "done") {
      return;
    }
    setHiddenActions((hidden) => ({ ...hidden, [key]: true }));
  }

  async function confirmCard(turnId: string, action: AssistantActionCard) {
    const key = `${turnId}:${action.id}`;
    if (
      confirmingRef.current.has(key) ||
      actionState[key]?.status === "pending" ||
      actionState[key]?.status === "done" ||
      hiddenActions[key]
    ) {
      return;
    }
    confirmingRef.current.add(key);
    setActionState((current) => ({
      ...current,
      [key]: { status: "pending" },
    }));
    try {
      const result = await confirmAssistantAction(action.payload);
      setActionState((current) => ({
        ...current,
        [key]: { status: "done", message: result.message },
      }));
    } catch (caught) {
      confirmingRef.current.delete(key);
      const message =
        caught instanceof ApiError || caught instanceof Error
          ? caught.message
          : LOAD_FAILED;
      setActionState((current) => ({
        ...current,
        [key]: { status: "error", message },
      }));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <AppHeader title="Спросить" backHref="/progress" />
      <div className="screen-pad-x flex flex-col gap-4 pb-6">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Спроси про еду, зал, вес, программу или что угодно по дневнику за 90
          дней. Ответ по твоим цифрам, целиком. Изменение приходит карточкой и
          не пишется, пока не нажмёшь подтверждение.
        </p>
        <AssistantThread
          turns={turns}
          actionState={actionState}
          hiddenActions={hiddenActions}
          onConfirm={(turnId, action) => void confirmCard(turnId, action)}
          onDismiss={dismissCard}
          endRef={endRef}
        />
        <AssistantComposer
          busy={busy}
          writing={writing}
          remaining={remaining}
          error={error}
          showExamples={turns.length === 0}
          onAsk={ask}
        />
      </div>
    </div>
  );
}
