"use client";

import { useRef, useState } from "react";
import {
  ASSISTANT_HISTORY_TURNS,
  ASSISTANT_MESSAGE_MAX,
  requestAssistantReply,
} from "@/entities/ai";
import { ApiError } from "@/shared/api";
import { LOAD_FAILED } from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";

const ASSISTANT_EXAMPLES = [
  "Как прошло за последние месяцы — еда, вес и штанга?",
  "Почему вес стоит, а рабочие растут?",
  "Что добрать сегодня и из каких моих продуктов?",
] as const;

type Turn = {
  id: string;
  role: "user" | "assistant";
  text: string;
  pending?: boolean;
};

function turnId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function AssistantScreen() {
  const [message, setMessage] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const writing = turns.some((turn) => turn.pending && turn.text.length > 0);

  function followReply() {
    requestAnimationFrame(() => {
      endRef.current?.scrollIntoView({ block: "nearest" });
    });
  }

  async function ask(text: string) {
    const trimmed = text.trim();
    if (busy || trimmed.length < 2) {
      return;
    }
    setBusy(true);
    setError(null);
    const history = turns
      .filter((turn) => !turn.pending && turn.text.trim().length > 0)
      .slice(-ASSISTANT_HISTORY_TURNS)
      .map((turn) => ({ role: turn.role, text: turn.text }));
    let opened = false;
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
            ? { ...turn, text: result.answer, pending: false }
            : turn,
        ),
      );
      setMessage("");
      setRemaining(result.remaining);
    } catch (caught) {
      dropOpen();
      if (caught instanceof ApiError && typeof caught.message === "string") {
        setError(caught.message);
      } else {
        setError(caught instanceof Error ? caught.message : LOAD_FAILED);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <AppHeader title="Спросить" backHref="/progress" />
      <div className="screen-pad-x flex flex-col gap-4 pb-6">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Спроси про еду, зал, вес, программу или что угодно по дневнику за 90
          дней. Ответ по твоим цифрам, целиком.
        </p>
        {turns.length === 0 ? (
          <div className="flex flex-col gap-2">
            {ASSISTANT_EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                className="card-surface px-4 py-3 text-left text-[0.9375rem] font-medium leading-snug transition-[transform,background-color] duration-200 ease-[var(--ease-out-soft)] hover:bg-muted/40 active:scale-[0.98]"
                onClick={() => setMessage(example)}
              >
                {example}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {turns.map((turn) => (
              <section
                key={turn.id}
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
              </section>
            ))}
            <div ref={endRef} />
          </div>
        )}
        <div className="flex flex-col gap-2.5 pt-1">
          <Textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Например: как связаны вес, белок и присед за эти месяцы?"
            rows={4}
            maxLength={ASSISTANT_MESSAGE_MAX}
            className="text-base"
          />
          <Button
            type="button"
            className="h-12 w-full text-base"
            disabled={busy || message.trim().length < 2}
            onClick={() => void ask(message)}
          >
            {busy ? (writing ? "Пишу…" : "Думаю…") : "Спросить"}
          </Button>
          {remaining != null ? (
            <p className="font-num text-center text-xs text-muted-foreground">
              Осталось вопросов сегодня: {remaining}
            </p>
          ) : null}
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>
      </div>
    </div>
  );
}
