"use client";

import { Mic } from "lucide-react";
import { dictateRemainingLine, formatSpeechClock } from "@/entities/ai";
import { DICTATE_IDLE_LINE, DICTATE_SPEAK_LINE } from "@/entities/nutrition";
import {
  AI_DICTATE_EMPTY,
  AI_DICTATE_OFF,
  AI_DICTATE_QUOTA,
} from "@/shared/lib/core";

const EQUALIZER_BARS = [
  { id: "b1", height: 11, delay: 0 },
  { id: "b2", height: 22, delay: 130 },
  { id: "b3", height: 16, delay: 260 },
  { id: "b4", height: 24, delay: 390 },
  { id: "b5", height: 12, delay: 520 },
] as const;

export function DictateStatusCopy({
  idle,
  unavailable,
  exhausted,
  empty,
  recording,
  seconds,
  remaining,
}: {
  idle: boolean;
  unavailable: boolean;
  exhausted: boolean;
  empty: boolean;
  recording: boolean;
  seconds: number;
  remaining: number | null;
}) {
  if (unavailable) {
    return <p className="text-base text-muted-foreground">{AI_DICTATE_OFF}</p>;
  }
  if (exhausted) {
    return (
      <p className="text-base text-muted-foreground">{AI_DICTATE_QUOTA}</p>
    );
  }

  const quotaLine = remaining == null ? null : dictateRemainingLine(remaining);

  return (
    <>
      {recording ? (
        <div className="card-surface animate-rise flex items-center gap-3.5 border-primary/25 bg-[color-mix(in_oklch,var(--primary)_7%,var(--card))] px-4 py-4">
          <span className="relative flex size-11 shrink-0 items-center justify-center">
            <span
              aria-hidden
              className="absolute inset-0 animate-ping rounded-full bg-primary/25 motion-reduce:hidden"
            />
            <span className="relative flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
              <Mic className="size-5" aria-hidden />
            </span>
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-num text-2xl font-bold leading-none">
              {formatSpeechClock(seconds)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {DICTATE_SPEAK_LINE}
            </p>
          </div>
          <div
            aria-hidden
            className="flex h-7 shrink-0 items-center gap-1 pr-1"
          >
            {EQUALIZER_BARS.map((bar) => (
              <span
                key={bar.id}
                className="w-1 animate-pulse rounded-full bg-primary/75 motion-reduce:animate-none"
                style={{
                  height: `${bar.height}px`,
                  animationDelay: `${bar.delay}ms`,
                }}
              />
            ))}
          </div>
        </div>
      ) : null}
      {idle && !recording ? (
        <div className="surface-inset flex flex-col gap-1 px-4 py-3.5">
          <p className="text-[0.9375rem] leading-relaxed text-foreground/90">
            {DICTATE_IDLE_LINE}
          </p>
          {quotaLine ? (
            <p className="font-num text-xs text-muted-foreground">
              {quotaLine}
            </p>
          ) : null}
        </div>
      ) : null}
      {empty ? (
        <p className="text-base text-muted-foreground">{AI_DICTATE_EMPTY}</p>
      ) : null}
      {!idle && quotaLine && !recording ? (
        <p className="font-num text-xs text-muted-foreground">{quotaLine}</p>
      ) : null}
    </>
  );
}
