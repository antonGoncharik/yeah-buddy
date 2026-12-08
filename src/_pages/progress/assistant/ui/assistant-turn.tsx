"use client";

import { memo, useCallback, useRef } from "react";
import type { AssistantActionCard } from "@/entities/ai";
import { AssistantActionCardView } from "./assistant-action-card";
import {
  type AssistantActionSlice,
  type AssistantActionSliceState,
  sliceAssistantActions,
} from "./slice-assistant-actions";

export type AssistantTurnModel = {
  id: string;
  role: "user" | "assistant";
  text: string;
  pending?: boolean;
  actions?: AssistantActionCard[];
};

export type AssistantActionState = AssistantActionSliceState;

function AssistantTurnView({
  turn,
  slice,
  onConfirm,
  onDismiss,
}: {
  turn: AssistantTurnModel;
  slice: AssistantActionSlice;
  onConfirm: (turnId: string, action: AssistantActionCard) => void;
  onDismiss: (key: string) => void;
}) {
  return (
    <section
      aria-busy={turn.pending ? true : undefined}
      className={
        turn.role === "user"
          ? "ml-8 rounded-2xl rounded-br-md bg-primary px-4 py-3 text-primary-foreground shadow-xs"
          : "card-surface mr-4 rounded-bl-md px-4 py-3.5"
      }
    >
      {turn.pending && turn.text.length === 0 ? (
        <p className="text-[0.9375rem] leading-relaxed text-muted-foreground">
          Думаю…
        </p>
      ) : (
        <p className="whitespace-pre-wrap text-[0.9375rem] leading-relaxed">
          {turn.text}
        </p>
      )}
      {turn.actions?.map((action) => {
        const key = `${turn.id}:${action.id}`;
        if (slice.hidden[key]) {
          return null;
        }
        const state = slice.state[key];
        return (
          <AssistantActionCardView
            key={key}
            card={action}
            status={state?.status}
            message={state?.message}
            onConfirm={() => onConfirm(turn.id, action)}
            onDismiss={() => onDismiss(key)}
          />
        );
      })}
    </section>
  );
}

const MemoAssistantTurn = memo(AssistantTurnView);

export function AssistantThread({
  turns,
  actionState,
  hiddenActions,
  onConfirm,
  onDismiss,
  endRef,
}: {
  turns: AssistantTurnModel[];
  actionState: Record<string, AssistantActionState>;
  hiddenActions: Record<string, true>;
  onConfirm: (turnId: string, action: AssistantActionCard) => void;
  onDismiss: (key: string) => void;
  endRef: React.RefObject<HTMLDivElement | null>;
}) {
  const cache = useRef(new Map<string, AssistantActionSlice>());
  const confirmRef = useRef(onConfirm);
  const dismissRef = useRef(onDismiss);
  confirmRef.current = onConfirm;
  dismissRef.current = onDismiss;
  const confirm = useCallback((turnId: string, action: AssistantActionCard) => {
    confirmRef.current(turnId, action);
  }, []);
  const dismiss = useCallback((key: string) => {
    dismissRef.current(key);
  }, []);

  if (turns.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-3">
      {turns.map((turn) => (
        <MemoAssistantTurn
          key={turn.id}
          turn={turn}
          slice={sliceAssistantActions(
            cache.current,
            turn,
            actionState,
            hiddenActions,
          )}
          onConfirm={confirm}
          onDismiss={dismiss}
        />
      ))}
      <div ref={endRef} />
    </div>
  );
}
