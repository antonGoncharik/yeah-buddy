"use client";

import { useState } from "react";
import { ASSISTANT_MESSAGE_MAX } from "@/entities/ai";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";

const ASSISTANT_EXAMPLES = [
  "Как прошло за последние месяцы — еда, вес и штанга?",
  "Почему вес стоит, а рабочие растут?",
  "Что добрать сегодня и из каких моих продуктов?",
] as const;

export function AssistantComposer({
  busy,
  writing,
  remaining,
  error,
  showExamples,
  onAsk,
}: {
  busy: boolean;
  writing: boolean;
  remaining: number | null;
  error: string | null;
  showExamples: boolean;
  onAsk: (text: string, clearDraft: () => void) => Promise<boolean>;
}) {
  const [message, setMessage] = useState("");

  return (
    <>
      {showExamples ? (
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
      ) : null}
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
          onClick={() => {
            void onAsk(message, () => setMessage(""));
          }}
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
    </>
  );
}
