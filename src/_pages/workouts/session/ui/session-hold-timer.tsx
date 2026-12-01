"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/shared/lib/core";
import { haptic, playTimerStepHaptic } from "@/shared/lib/telegram";

export function SessionHoldTimer({
  seconds,
  disabled,
}: {
  seconds: number | null;
  disabled: boolean;
}) {
  const total = seconds != null && seconds > 0 ? Math.round(seconds) : 0;
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const [progress, setProgress] = useState(0);
  const sounded = useRef<number | null>(null);

  useEffect(() => {
    if (endsAt == null || total <= 0) {
      return;
    }

    function sync() {
      const remainingMs = Math.max(0, (endsAt ?? 0) - Date.now());
      const next = Math.max(0, Math.ceil(remainingMs / 1000));
      setLeft((prev) => (prev === next ? prev : next));
      setProgress(Math.min(1, Math.max(0, 1 - remainingMs / (total * 1000))));
      if (sounded.current !== next) {
        sounded.current = next;
        playTimerStepHaptic(next);
      }
      return next;
    }

    const id = window.setInterval(() => {
      if (sync() === 0) {
        window.clearInterval(id);
      }
    }, 80);
    document.addEventListener("visibilitychange", sync);
    if (sync() === 0) {
      window.clearInterval(id);
    }

    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [endsAt, total]);

  if (total <= 0) {
    return null;
  }

  const running = left != null && left > 0;
  const done = left === 0;

  return (
    <button
      type="button"
      className={cn(
        "relative h-12 w-full overflow-hidden rounded-xl border text-base font-semibold transition-colors disabled:opacity-50",
        running
          ? "border-primary/35 bg-card text-primary"
          : done
            ? "animate-recap-glow border-primary/35 bg-primary/10 text-primary"
            : "border-border/70 bg-card text-foreground shadow-2xs",
      )}
      disabled={disabled}
      onClick={() => {
        if (running) {
          return;
        }
        haptic("tap");
        sounded.current = total;
        setProgress(0);
        setLeft(total);
        setEndsAt(Date.now() + total * 1000);
      }}
    >
      {running ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 bg-primary/16 transition-[width] duration-75 ease-linear"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      ) : null}
      <span className="font-num relative z-10">
        {running
          ? `${left} с`
          : done
            ? `Готово · Ещё раз (${total} с)`
            : `Засечь ${total} с`}
      </span>
    </button>
  );
}
