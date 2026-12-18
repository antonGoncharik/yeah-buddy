"use client";

import { useEffect, useRef, useState } from "react";
import {
  flushOutbox,
  type OutboxBannerPhase,
  outboxBannerCopy,
  outboxBannerQueueKey,
  outboxBannerShowsRetry,
  outboxBannerVisible,
  readOutboxBanner,
  releaseOutboxBackoff,
  subscribeOutboxBanner,
} from "@/entities/sync";
import {
  deadOutboxCount,
  listOutbox,
  retryAllDeadOutbox,
  subscribeDeadOutbox,
  subscribeOutbox,
} from "@/shared/api";
import { OUTBOX_DISMISS, OUTBOX_RETRY } from "@/shared/lib/core";

export function OutboxSync() {
  const [phase, setPhase] = useState<OutboxBannerPhase>("hidden");
  const [dismissed, setDismissed] = useState(false);
  const phaseRef = useRef(phase);
  const queueKeyRef = useRef("");
  phaseRef.current = phase;

  useEffect(() => {
    const refresh = () => {
      const next = readOutboxBanner();
      const key = outboxBannerQueueKey(listOutbox().length, deadOutboxCount());
      if (phaseRef.current !== next || queueKeyRef.current !== key) {
        setDismissed(false);
      }
      queueKeyRef.current = key;
      setPhase(next);
    };
    refresh();
    const stopBanner = subscribeOutboxBanner(refresh);
    const stopQueue = subscribeOutbox(refresh);
    const stopDead = subscribeDeadOutbox(refresh);
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    return () => {
      stopBanner();
      stopQueue();
      stopDead();
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
    };
  }, []);

  useEffect(() => {
    void flushOutbox();

    function onOnline() {
      releaseOutboxBackoff();
      void flushOutbox();
    }

    function onVisible() {
      if (document.visibilityState === "visible") {
        void flushOutbox();
      }
    }

    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  if (phase === "hidden" || !outboxBannerVisible({ phase, dismissed })) {
    return null;
  }

  const copy = outboxBannerCopy(phase);
  const live = phase === "offline" || phase === "sending";
  const retry = outboxBannerShowsRetry(phase);

  return (
    <p
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 z-40 mx-auto flex max-w-lg justify-center px-4"
      style={{
        bottom:
          "calc(var(--app-bottom-nav-block) + var(--app-chrome-bottom, 0px) + 0.75rem)",
      }}
    >
      <span className="pointer-events-auto inline-flex max-w-full items-center gap-2 rounded-full border border-border/60 bg-card/95 px-3.5 py-2 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur-md">
        <span
          aria-hidden
          className={
            live
              ? "size-2 shrink-0 rounded-full bg-primary motion-safe:animate-pulse"
              : "size-2 shrink-0 rounded-full bg-primary"
          }
        />
        <span className="min-w-0 text-left leading-snug">{copy}</span>
        {retry ? (
          <button
            type="button"
            className="shrink-0 font-semibold text-foreground"
            onClick={() => {
              setDismissed(false);
              releaseOutboxBackoff();
              retryAllDeadOutbox();
              void flushOutbox();
            }}
          >
            {OUTBOX_RETRY}
          </button>
        ) : null}
        {retry ? (
          <button
            type="button"
            className="shrink-0 font-semibold text-foreground"
            onClick={() => setDismissed(true)}
          >
            {OUTBOX_DISMISS}
          </button>
        ) : null}
      </span>
    </p>
  );
}
