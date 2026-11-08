"use client";

import type { Dispatch, SetStateAction } from "react";
import type { SessionDetail } from "@/entities/workout";
import {
  type EaseWeekKind,
  easeWeekConfirm,
  sessionFailAction,
} from "@/entities/workout";
import { postJson } from "@/shared/api";
import { haptic } from "@/shared/lib/telegram";
import { useConfirm } from "@/shared/ui/confirm-provider";

export function useSessionEaseWeek({
  detail,
  easeWeek,
  easeSessionId,
  setBusy,
  setError,
  onApplied,
}: {
  detail: SessionDetail | null;
  easeWeek: EaseWeekKind | null;
  easeSessionId: string | null;
  setBusy: Dispatch<SetStateAction<boolean>>;
  setError: Dispatch<SetStateAction<string | null>>;
  onApplied: (sessionDate: string) => Promise<void>;
}) {
  const confirm = useConfirm();

  const activeEaseWeek =
    detail && easeWeek && detail.session.id === easeSessionId ? easeWeek : null;

  async function easeWeekNow(): Promise<boolean> {
    if (!detail || easeWeek == null || detail.session.id !== easeSessionId) {
      return false;
    }
    const kind = easeWeek;
    const ok = await confirm({
      message: easeWeekConfirm(kind),
      confirmLabel: kind === "deload" ? "Открыть" : "Снизить",
      cancelLabel: "Оставить",
    });
    if (!ok) {
      return false;
    }

    setBusy(true);
    setError(null);
    try {
      await postJson(`/api/sessions/${detail.session.id}/ease-week`, {});
      haptic("success");
      await onApplied(detail.session.session_date);
      return true;
    } catch (caught) {
      sessionFailAction((message) => setError(message), caught);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { easeWeek: activeEaseWeek, easeWeekNow };
}
