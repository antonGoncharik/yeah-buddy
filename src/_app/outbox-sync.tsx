"use client";

import { useEffect, useState } from "react";
import {
  flushOutbox,
  type OutboxBannerPhase,
  outboxBannerCopy,
  readOutboxBanner,
  releaseOutboxBackoff,
  subscribeOutboxBanner,
} from "@/entities/sync";
import { subscribeDeadOutbox, subscribeOutbox } from "@/shared/api";
import { OUTBOX_RETRY } from "@/shared/lib/core";

export function OutboxSync() {
  const [phase, setPhase] = useState<OutboxBannerPhase>("hidden");

  useEffect(() => {
    const refresh = () => setPhase(readOutboxBanner());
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

  if (phase === "hidden") {
    return null;
  }

  const copy = outboxBannerCopy(phase);
  const live = phase === "offline" || phase === "sending";

  return (
    <>
      <div className="h-11" aria-hidden />
      <p
        role="status"
        aria-live="polite"
        className="app-fixed-bottom pointer-events-none fixed inset-x-0 z-[11] mx-auto flex max-w-lg justify-center px-4 pb-[var(--app-nav-clearance)]"
      >
        <span className="pointer-events-auto mb-1.5 inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/90 px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur-md">
          <span
            aria-hidden
            className={
              live
                ? "size-2 rounded-full bg-primary motion-safe:animate-pulse"
                : "size-2 rounded-full bg-primary"
            }
          />
          {copy}
          {phase === "offline" ? (
            <button
              type="button"
              className="font-semibold text-foreground"
              onClick={() => {
                releaseOutboxBackoff();
                void flushOutbox();
              }}
            >
              {OUTBOX_RETRY}
            </button>
          ) : null}
        </span>
      </p>
    </>
  );
}
