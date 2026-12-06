"use client";

import { type ReactNode, useRef, useState } from "react";

import type { chartLayout, chartSeries } from "@/shared/lib/chart";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";

type ChartLayout = NonNullable<ReturnType<typeof chartLayout>>;
type ChartSeries = NonNullable<ReturnType<typeof chartSeries>>;

export type TrendScrubPoint = {
  value: string;
  sub?: string;
};

export const CHART_OVERLAY_COLOR =
  "color-mix(in oklab, var(--foreground) 78%, var(--card))";

export function TrendPlot({
  layout,
  series,
  overlay,
  overlayColor,
  overlayDash = "6 5",
  color,
  fillId,
  ariaLabel,
  maxLabel,
  minLabel,
  endLabel,
  extraMaxLabel,
  guideY,
  endValue,
  scrubPoints,
  className,
  children,
}: {
  layout: ChartLayout;
  series: ChartSeries;
  overlay?: ChartSeries;
  overlayColor?: string;
  overlayDash?: string;
  color: string;
  fillId: string;
  ariaLabel: string;
  maxLabel: string;
  minLabel: string;
  endLabel: string;
  extraMaxLabel?: string;
  guideY?: number;
  endValue?: string;
  scrubPoints?: ReadonlyArray<TrendScrubPoint>;
  className?: string;
  children?: ReactNode;
}) {
  const { width, height, pad } = layout;
  const lastDot = series.dots[series.dots.length - 1];
  const dots = notableDots(series.dots);
  const peak = peakDot(series.dots);
  const showPeak =
    peak != null &&
    lastDot != null &&
    (peak.x !== lastDot.x || peak.y !== lastDot.y);
  const callout = endValue;
  const showScaleMax = maxLabel !== endValue;
  const endAnchor =
    lastDot && callout ? endValueAnchor(lastDot, width, pad) : null;
  const showGuide =
    guideY != null && guideY > pad + 10 && guideY < height - pad - 10;

  const interactive =
    scrubPoints != null &&
    scrubPoints.length === series.dots.length &&
    series.dots.length >= 2;
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const activeIndexRef = useRef<number | null>(null);
  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    wasPinnedIndex: number | null;
    locked: "x" | "y" | null;
  } | null>(null);

  const activeDot =
    interactive && activeIndex != null ? series.dots[activeIndex] : null;
  const activeScrub =
    interactive && activeIndex != null ? scrubPoints[activeIndex] : null;
  const scrubbing = activeDot != null && activeScrub != null;

  function resolveIndex(el: HTMLElement, clientX: number): number {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) {
      return series.dots.length - 1;
    }
    const viewX = ((clientX - rect.left) / rect.width) * width;
    return nearestDotIndex(series.dots, viewX);
  }

  function applyIndex(next: number | null, withHaptic: boolean) {
    if (activeIndexRef.current === next) {
      return;
    }
    activeIndexRef.current = next;
    setActiveIndex(next);
    if (withHaptic && next != null) {
      haptic("tick");
    }
  }

  const pillLeftPct = activeDot
    ? Math.min(84, Math.max(16, (activeDot.x / width) * 100))
    : 50;

  const svg = (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn("h-48 w-full overflow-visible", className)}
      role="img"
      aria-label={ariaLabel}
    >
      <defs>
        <linearGradient id={`trend-fill-${fillId}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="60%" stopColor={color} stopOpacity="0.08" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`trend-glow-${fillId}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={color} stopOpacity="0.55" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      {layout.gridY.map((y) => (
        <line
          key={y}
          x1={pad}
          x2={width - pad}
          y1={y}
          y2={y}
          stroke="color-mix(in oklab, var(--foreground) 10%, transparent)"
          strokeWidth="1"
        />
      ))}
      {showGuide ? (
        <line
          x1={pad}
          x2={width - pad}
          y1={guideY}
          y2={guideY}
          stroke={color}
          strokeOpacity="0.35"
          strokeWidth="1.25"
          strokeDasharray="4 4"
        />
      ) : null}
      {children}
      <path
        d={series.area}
        fill={`url(#trend-fill-${fillId})`}
        className="origin-bottom motion-safe:animate-fade"
      />
      <path
        d={series.line}
        fill="none"
        className="motion-safe:animate-draw-line"
        stroke={color}
        strokeWidth="2.75"
        strokeLinejoin="round"
        strokeLinecap="round"
        pathLength={1}
      />
      {overlay ? (
        <path
          d={overlay.line}
          fill="none"
          stroke={overlayColor ?? CHART_OVERLAY_COLOR}
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
          strokeDasharray={overlayDash || undefined}
        />
      ) : null}
      {showPeak && peak && !scrubbing ? (
        <circle
          cx={peak.x}
          cy={peak.y}
          r="6.5"
          fill="none"
          stroke={color}
          strokeWidth="1.25"
          strokeOpacity="0.5"
        />
      ) : null}
      {dots.map((dot, index) => {
        const last =
          lastDot != null && dot.x === lastDot.x && dot.y === lastDot.y;
        return (
          <g
            key={`${dot.x}-${dot.y}`}
            className="motion-safe:animate-fade"
            style={{ animationDelay: `${120 + index * 40}ms` }}
          >
            {last && !scrubbing ? (
              <circle
                cx={dot.x}
                cy={dot.y}
                r="13"
                fill={`url(#trend-glow-${fillId})`}
                className="motion-safe:animate-chart-halo"
              />
            ) : null}
            <circle
              cx={dot.x}
              cy={dot.y}
              r={last && !scrubbing ? 5.2 : 3}
              fill={color}
              fillOpacity={scrubbing ? 0.55 : 1}
              stroke="var(--card)"
              strokeWidth={last && !scrubbing ? 2.4 : 1.5}
            />
          </g>
        );
      })}
      {activeDot ? (
        <g>
          <line
            x1={activeDot.x}
            x2={activeDot.x}
            y1={pad}
            y2={height - pad}
            stroke={color}
            strokeOpacity="0.5"
            strokeWidth="1.35"
            strokeDasharray="3 3"
          />
          <circle
            cx={activeDot.x}
            cy={activeDot.y}
            r="10"
            fill={color}
            fillOpacity="0.18"
          />
          <circle
            cx={activeDot.x}
            cy={activeDot.y}
            r="5.5"
            fill={color}
            stroke="var(--card)"
            strokeWidth="2.4"
          />
        </g>
      ) : null}
      {lastDot && callout && endAnchor && !scrubbing ? (
        <text
          x={endAnchor.x}
          y={endAnchor.y}
          textAnchor={endAnchor.anchor}
          fill={color}
          className="font-num text-[11px] font-bold"
        >
          {callout}
        </text>
      ) : null}
      {showScaleMax && !scrubbing ? (
        <text
          x={pad}
          y="12"
          fill={color}
          className="font-num text-[11px] font-semibold"
        >
          {maxLabel}
        </text>
      ) : null}
      {extraMaxLabel && !scrubbing ? (
        <text
          x={width - pad}
          y="12"
          textAnchor="end"
          fill={CHART_OVERLAY_COLOR}
          className="font-num text-[11px] font-semibold"
        >
          {extraMaxLabel}
        </text>
      ) : null}
      <text
        x={pad}
        y={height - 4}
        className="font-num fill-muted-foreground text-[10.5px]"
      >
        {minLabel}
      </text>
      <text
        x={width - pad}
        y={height - 4}
        textAnchor="end"
        className="fill-muted-foreground text-[10.5px]"
      >
        {endLabel}
      </text>
    </svg>
  );

  if (!interactive) {
    return svg;
  }

  return (
    <div
      className="relative touch-pan-y select-none"
      onPointerDown={(event) => {
        const idx = resolveIndex(event.currentTarget, event.clientX);
        gestureRef.current = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          wasPinnedIndex: activeIndexRef.current,
          locked: null,
        };
        applyIndex(idx, event.pointerType !== "mouse");
      }}
      onPointerMove={(event) => {
        const gesture = gestureRef.current;
        if (!gesture) {
          if (event.pointerType === "mouse") {
            applyIndex(resolveIndex(event.currentTarget, event.clientX), false);
          }
          return;
        }
        if (gesture.pointerId !== event.pointerId) {
          return;
        }
        if (gesture.locked == null) {
          const dx = Math.abs(event.clientX - gesture.startX);
          const dy = Math.abs(event.clientY - gesture.startY);
          if (dy > 8 && dy > dx) {
            gesture.locked = "y";
            applyIndex(null, false);
            return;
          }
          if (dx > 6) {
            gesture.locked = "x";
            try {
              event.currentTarget.setPointerCapture(event.pointerId);
            } catch {
              // ignore if pointer already lost
            }
          }
        }
        if (gesture.locked === "y") {
          return;
        }
        applyIndex(
          resolveIndex(event.currentTarget, event.clientX),
          event.pointerType !== "mouse",
        );
      }}
      onPointerUp={(event) => {
        const gesture = gestureRef.current;
        gestureRef.current = null;
        if (!gesture || gesture.pointerId !== event.pointerId) {
          return;
        }
        if (gesture.locked === "x") {
          applyIndex(null, false);
          return;
        }
        if (
          gesture.locked == null &&
          event.pointerType !== "mouse" &&
          gesture.wasPinnedIndex != null &&
          gesture.wasPinnedIndex === activeIndexRef.current
        ) {
          applyIndex(null, false);
        }
      }}
      onPointerCancel={() => {
        gestureRef.current = null;
        applyIndex(null, false);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse" && gestureRef.current == null) {
          applyIndex(null, false);
        }
      }}
    >
      {activeScrub ? (
        <div
          aria-live="polite"
          className="pointer-events-none absolute -top-1 z-10 flex -translate-x-1/2 items-baseline gap-1.5 whitespace-nowrap rounded-full border border-border/60 bg-card/92 px-2.5 py-0.5 text-xs shadow-sm backdrop-blur-md"
          style={{ left: `${pillLeftPct}%` }}
        >
          <span className="font-num font-bold text-foreground">
            {activeScrub.value}
          </span>
          {activeScrub.sub ? (
            <span className="text-[11px] text-muted-foreground">
              · {activeScrub.sub}
            </span>
          ) : null}
        </div>
      ) : null}
      {svg}
    </div>
  );
}

export type ChartLegendItem = {
  label: string;
  color?: string;
  swatch: "line" | "dash" | "bar";
};

export function ChartLegend({ items }: { items: ChartLegendItem[] }) {
  if (items.length === 0) {
    return null;
  }

  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
      {items.map((item) => (
        <li
          key={item.label}
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <LegendSwatch swatch={item.swatch} color={item.color} />
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}

export function ChartInsight({ children }: { children: ReactNode }) {
  if (children == null || children === "") {
    return null;
  }

  return (
    <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>
  );
}

function LegendSwatch({
  swatch,
  color,
}: {
  swatch: ChartLegendItem["swatch"];
  color?: string;
}) {
  const stroke = color ?? CHART_OVERLAY_COLOR;

  if (swatch === "bar") {
    const current = color != null;
    return (
      <span aria-hidden className="flex h-2.5 w-1.5 shrink-0 items-end">
        <span
          className={cn(
            "w-full rounded-t-sm",
            current ? "h-full bg-primary" : "h-[60%] bg-primary/28",
          )}
        />
      </span>
    );
  }

  if (swatch === "dash") {
    return (
      <svg aria-hidden viewBox="0 0 22 10" className="h-2.5 w-[22px] shrink-0">
        <line
          x1="1"
          y1="5"
          x2="21"
          y2="5"
          fill="none"
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinecap="butt"
          strokeDasharray="5 3"
        />
      </svg>
    );
  }

  return (
    <svg aria-hidden viewBox="0 0 22 10" className="h-2.5 w-[22px] shrink-0">
      <line
        x1="1.5"
        y1="5"
        x2="16"
        y2="5"
        fill="none"
        stroke={stroke}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="18" cy="5" r="2.2" fill={stroke} />
    </svg>
  );
}

export function ChartEmpty({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <p
      className={cn(
        "py-6 text-center text-sm leading-relaxed text-muted-foreground",
        className,
      )}
    >
      {children}
    </p>
  );
}

function notableDots(dots: Array<{ x: number; y: number }>) {
  if (dots.length <= 16) {
    return dots;
  }

  const first = dots[0];
  const last = dots[dots.length - 1];
  const peak = peakDot(dots);
  if (!first || !last) {
    return dots.slice(-1);
  }

  const picked = [first];
  if (
    peak &&
    (peak.x !== first.x || peak.y !== first.y) &&
    (peak.x !== last.x || peak.y !== last.y)
  ) {
    picked.push(peak);
  }
  if (last.x !== first.x || last.y !== first.y) {
    picked.push(last);
  }
  return picked;
}

function peakDot(dots: Array<{ x: number; y: number }>) {
  const first = dots[0];
  if (!first) {
    return null;
  }

  let peak = first;
  for (const dot of dots) {
    if (dot.y < peak.y) {
      peak = dot;
    }
  }
  return peak;
}

function endValueAnchor(
  dot: { x: number; y: number },
  width: number,
  pad: number,
): { x: number; y: number; anchor: "start" | "end" } {
  const nearRight = dot.x > width - pad - 52;
  const nearTop = dot.y < pad + 18;
  return {
    x: nearRight ? dot.x - 10 : dot.x + 10,
    y: nearTop ? dot.y + 16 : dot.y - 12,
    anchor: nearRight ? "end" : "start",
  };
}

function nearestDotIndex(
  dots: ReadonlyArray<{ x: number; y: number }>,
  viewX: number,
): number {
  let bestIndex = 0;
  let bestDist = Number.POSITIVE_INFINITY;
  for (let index = 0; index < dots.length; index += 1) {
    const dot = dots[index];
    if (!dot) {
      continue;
    }
    const dist = Math.abs(dot.x - viewX);
    if (dist < bestDist) {
      bestDist = dist;
      bestIndex = index;
    }
  }
  return bestIndex;
}
