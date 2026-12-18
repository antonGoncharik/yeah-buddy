"use client";

import { useState } from "react";
import { ASSISTANT_MESSAGE_MAX } from "@/entities/ai";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";

const ASSISTANT_EXAMPLES = [
  "Что добрать сегодня по белку и калориям?",
  "Какие витамины закрывает сегодняшняя еда?",
  "Как прошли последние месяцы — еда, вес и штанга?",
  "Почему вес стоит, а рабочие растут?",
  "Что изменить в тренировке на этой неделе?",
  "Где я не добираю углеводы в зале?",
] as const;

export function AssistantExamples({
  onSend,
}: {
  onSend: (text: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      {ASSISTANT_EXAMPLES.map((example) => (
        <button
          key={example}
          type="button"
          className="card-surface px-4 py-3 text-left text-[0.9375rem] font-medium leading-snug transition-[transform,background-color] duration-200 ease-[var(--ease-out-soft)] hover:bg-muted/40 active:scale-[0.98]"
          onClick={() => onSend(example)}
        >
          {example}
        </button>
      ))}
    </div>
  );
}

export function AssistantComposer({
  busy,
  writing,
  remaining,
  error,
  onAsk,
}: {
  busy: boolean;
  writing: boolean;
  remaining: number | null;
  error: string | null;
  onAsk: (text: string, clearDraft: () => void) => Promise<boolean>;
}) {
  const [message, setMessage] = useState("");

  function submit() {
    void onAsk(message, () => setMessage(""));
  }

  return (
    <div className="flex flex-col gap-2">
      {remaining != null ? (
        <p className="font-num text-center text-xs text-muted-foreground">
          Осталось вопросов сегодня: {remaining}
        </p>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="flex items-end gap-2">
        <Textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder="Спроси про еду, зал или вес"
          rows={4}
          maxLength={ASSISTANT_MESSAGE_MAX}
          className="max-h-48 min-h-24 flex-1 py-2.5 text-base placeholder:text-[0.9375rem]"
        />
        <Button
          type="button"
          className="h-12 shrink-0 px-4 text-base"
          disabled={busy || message.trim().length < 2}
          onClick={submit}
        >
          {busy ? (writing ? "Пишу…" : "Жду") : "Спросить"}
        </Button>
      </div>
    </div>
  );
}
