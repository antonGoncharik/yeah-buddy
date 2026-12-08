"use client";

import { plateColor } from "@/entities/workout";
import { cn } from "@/shared/lib/core";

const RING_RADIUS = 78;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

export function RestPlate({
  label,
  fraction,
  plateKg,
  numeric,
}: {
  label: string;
  /** Share of the ring still left, from 1 (full plate) to 0. */
  fraction: number;
  plateKg: number;
  numeric: boolean;
}) {
  const color = plateColor(plateKg);
  const left = Math.min(1, Math.max(0, fraction));
  const caption = numeric ? `Отдых ${label}` : label;

  return (
    <div
      className="@container relative size-[min(15.5rem,calc(100dvh-var(--app-bottom-nav-block)-29rem))] shrink-0"
      role="timer"
      aria-label={caption}
    >
      <svg aria-hidden viewBox="0 0 200 200" className="size-full">
        <circle cx="100" cy="100" r="96" fill={color} fillOpacity="0.16" />
        <circle
          cx="100"
          cy="100"
          r="94"
          fill="none"
          stroke={color}
          strokeWidth="7"
        />
        <circle
          cx="100"
          cy="100"
          r={RING_RADIUS}
          fill="none"
          stroke={color}
          strokeOpacity="0.22"
          strokeWidth="22"
        />
        <circle
          cx="100"
          cy="100"
          r={RING_RADIUS}
          fill="none"
          stroke={color}
          strokeWidth="22"
          transform="rotate(-90 100 100)"
          className="transition-[stroke-dashoffset] duration-300 ease-linear motion-reduce:transition-none"
          style={{
            strokeDasharray: RING_LENGTH,
            strokeDashoffset: RING_LENGTH * (1 - left),
          }}
        />
        <circle cx="100" cy="100" r="62" className="fill-card" />
        <circle
          cx="100"
          cy="100"
          r="62"
          fill="none"
          stroke={color}
          strokeOpacity="0.4"
          strokeWidth="3"
        />
      </svg>
      <div className="absolute inset-[19%] flex items-center justify-center">
        <p
          aria-hidden
          className={cn(
            "text-center text-balance",
            numeric
              ? "font-num text-[clamp(1.6rem,22cqw,3.4rem)] font-bold leading-none tracking-tight"
              : "px-1 text-[clamp(1.15rem,16cqw,2.25rem)] font-semibold leading-tight tracking-tight",
          )}
        >
          {label}
        </p>
      </div>
    </div>
  );
}
