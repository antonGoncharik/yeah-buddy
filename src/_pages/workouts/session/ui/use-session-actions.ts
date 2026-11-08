"use client";

import { type Dispatch, type SetStateAction, useRef } from "react";
import type { SessionDetail, SetDraft } from "@/entities/workout";
import {
  preferLiveCompleted,
  readSessionDetail,
  sessionFailAction,
} from "@/entities/workout";
import { writeJson } from "@/shared/api";
import { useSessionCompleteActions } from "./use-session-complete-actions";
import { useSessionEdits } from "./use-session-edits";

export function useSessionActions({
  detail,
  note,
  drafts,
  sessionUrl,
  applyDetail,
  loadFollowUp,
  setBusy,
  setError,
  setCorrecting,
  setDetail,
  correcting,
}: {
  detail: SessionDetail | null;
  note: string;
  drafts: Record<string, SetDraft>;
  sessionUrl: string;
  applyDetail: (next: SessionDetail) => void;
  loadFollowUp: (sessionDate: string) => Promise<void>;
  setBusy: Dispatch<SetStateAction<boolean>>;
  setError: Dispatch<SetStateAction<string | null>>;
  setCorrecting: Dispatch<SetStateAction<boolean>>;
  setDetail: Dispatch<SetStateAction<SessionDetail | null>>;
  correcting: boolean;
}) {
  const detailRef = useRef(detail);
  detailRef.current = detail;
  const completing = useRef(false);

  async function runBusy(work: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (caught) {
      sessionFailAction((message) => setError(message), caught);
    } finally {
      setBusy(false);
    }
  }

  function applyPayload(data: unknown): SessionDetail | null {
    const parsed = readSessionDetail(data);
    if (!parsed) {
      return null;
    }
    const next = preferLiveCompleted(detailRef.current, parsed);
    writeJson(sessionUrl, next);
    applyDetail(next);
    return next;
  }

  const { complete, saveFeel } = useSessionCompleteActions({
    detailRef,
    completing,
    note,
    drafts,
    sessionUrl,
    applyDetail,
    loadFollowUp,
    setBusy,
    setError,
    setCorrecting,
    setDetail,
    correcting,
  });

  const edits = useSessionEdits({
    detail,
    note,
    applyPayload,
    runBusy,
    setError,
    setDetail,
  });

  return {
    complete,
    saveFeel,
    ...edits,
  };
}
