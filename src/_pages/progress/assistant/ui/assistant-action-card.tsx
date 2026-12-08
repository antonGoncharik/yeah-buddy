"use client";

import type { AssistantActionCard } from "@/entities/ai";
import { Button } from "@/shared/ui/button";

type ActionStatus = "pending" | "done" | "error";

export function AssistantActionCardView({
  card,
  status,
  message,
  onConfirm,
  onDismiss,
}: {
  card: AssistantActionCard;
  status?: ActionStatus;
  message?: string;
  onConfirm: () => void;
  onDismiss: () => void;
}) {
  const pending = status === "pending";
  return (
    <div className="mt-2.5 flex flex-col gap-2 rounded-xl bg-muted/40 px-3 py-3">
      <p className="text-[0.9375rem] font-medium leading-snug">{card.title}</p>
      {status === "done" ? (
        <p className="text-sm leading-relaxed text-muted-foreground">
          {message ?? "Записано."}
        </p>
      ) : (
        <>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {card.detail}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              className="h-10 flex-1"
              disabled={pending}
              onClick={onConfirm}
            >
              {pending ? "Записываю…" : card.confirmLabel}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-10 flex-1"
              disabled={pending}
              onClick={onDismiss}
            >
              Не надо
            </Button>
          </div>
          {status === "error" && message ? (
            <p className="text-sm text-destructive">{message}</p>
          ) : null}
        </>
      )}
    </div>
  );
}
