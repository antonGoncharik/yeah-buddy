"use client";

import { useEffect, useState } from "react";
import { flushOutbox, releaseOutboxBackoff } from "@/entities/sync";
import { listOutbox, subscribeOutbox } from "@/shared/api";
import { PENDING_WRITES } from "@/shared/lib/core";

export function OutboxSync() {
  const [pending, setPending] = useState(() => listOutbox().length > 0);

  useEffect(() => {
    setPending(listOutbox().length > 0);
    return subscribeOutbox((ops) => setPending(ops.length > 0));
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

  if (!pending) {
    return null;
  }

  return (
    <>
      <div className="h-11" aria-hidden />
      <p
        role="status"
        aria-live="polite"
        className="app-fixed-bottom pointer-events-none fixed inset-x-0 z-[11] mx-auto flex max-w-lg justify-center px-4 pb-[var(--app-nav-clearance)]"
      >
        <span className="mb-1.5 inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/90 px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur-md">
          <span
            aria-hidden
            className="size-2 rounded-full bg-primary motion-safe:animate-pulse"
          />
          {PENDING_WRITES}
        </span>
      </p>
    </>
  );
}
