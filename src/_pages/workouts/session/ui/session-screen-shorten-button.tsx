"use client";

import type { SessionDetail } from "@/entities/workout";
import {
  canShortenSession,
  pairWith,
  writeSessionPairs,
} from "@/entities/workout";
import { useConfirm } from "@/shared/ui/confirm-provider";
import { sessionPlanChipClass } from "./session-plan-chip";

export function SessionScreenShortenButton({
  sessionId,
  detail,
  busy,
  onShorten,
  onPairsApplied,
}: {
  sessionId: string;
  detail: SessionDetail;
  busy: boolean;
  onShorten: () => Promise<Array<[string, string]> | null>;
  onPairsApplied: (pairs: Record<string, string>) => void;
}) {
  const confirm = useConfirm();

  if (!canShortenSession(detail.exercises)) {
    return null;
  }

  return (
    <button
      type="button"
      className={sessionPlanChipClass}
      disabled={busy}
      onClick={() => {
        void (async () => {
          const ok = await confirm({
            message:
              "Оставить по два рабочих подхода и связать соседние упражнения?",
            confirmLabel: "Ужать",
            cancelLabel: "Оставить",
          });
          if (!ok) {
            return;
          }
          const nextPairs = await onShorten();
          if (!nextPairs || nextPairs.length === 0) {
            return;
          }
          const stored = nextPairs.reduce(
            (current, [left, right]) => pairWith(current, left, right),
            {} as Record<string, string>,
          );
          writeSessionPairs(sessionId, stored);
          onPairsApplied(stored);
        })();
      }}
    >
      Мало времени
    </button>
  );
}
