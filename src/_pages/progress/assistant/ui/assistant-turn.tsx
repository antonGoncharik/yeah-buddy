"use client";

import { memo, useCallback, useRef } from "react";
import type { AssistantActionCard, AssistantInline } from "@/entities/ai";
import { parseAssistantMessage } from "@/entities/ai";
import { ScreenLoading } from "@/shared/ui/screen-status";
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
        <ScreenLoading title="Смотрю дневник…" plain embedded />
      ) : turn.role === "user" ? (
        <p className="whitespace-pre-wrap text-[0.9375rem] leading-relaxed">
          {turn.text}
        </p>
      ) : (
        <AssistantMessage text={turn.text} />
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

function uniqueKey(base: string, seen: Map<string, number>): string {
  const count = seen.get(base) ?? 0;
  seen.set(base, count + 1);
  return count === 0 ? base : `${base}#${count}`;
}

function inlineText(parts: AssistantInline[]): string {
  return parts.map((part) => `${part.strong ? "*" : ""}${part.text}`).join("");
}

function AssistantMessage({ text }: { text: string }) {
  const blocks = parseAssistantMessage(text);
  if (blocks.length === 0) {
    return null;
  }
  const seen = new Map<string, number>();
  return (
    <div className="flex flex-col gap-2 text-[0.9375rem] leading-relaxed">
      {blocks.map((block) => {
        if (block.kind === "ul" || block.kind === "ol") {
          const ListTag = block.kind === "ul" ? "ul" : "ol";
          const itemSeen = new Map<string, number>();
          return (
            <ListTag
              key={uniqueKey(block.kind, seen)}
              className={
                block.kind === "ul"
                  ? "list-disc space-y-1 pl-5"
                  : "list-decimal space-y-1 pl-5"
              }
            >
              {block.items.map((item) => (
                <li key={uniqueKey(inlineText(item), itemSeen)}>
                  <AssistantInlines parts={item} />
                </li>
              ))}
            </ListTag>
          );
        }
        return (
          <p key={uniqueKey(`p:${inlineText(block.inlines)}`, seen)}>
            <AssistantInlines parts={block.inlines} />
          </p>
        );
      })}
    </div>
  );
}

function AssistantInlines({ parts }: { parts: AssistantInline[] }) {
  const seen = new Map<string, number>();
  return (
    <>
      {parts.map((part) => {
        const key = uniqueKey(`${part.strong ? "s" : "t"}:${part.text}`, seen);
        return part.strong ? (
          <strong key={key} className="font-semibold">
            {part.text}
          </strong>
        ) : (
          <span key={key}>{part.text}</span>
        );
      })}
    </>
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
