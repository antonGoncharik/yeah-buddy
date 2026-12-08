"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";

const ITEM_WIDTH_PX = 14;

export function readRulerValue(
  scrollLeft: number,
  itemWidth: number,
  min: number,
  max: number,
): number {
  if (itemWidth <= 0 || max < min) {
    return min;
  }
  const index = Math.round(scrollLeft / itemWidth);
  const last = max - min;
  const clamped = Math.min(Math.max(index, 0), last);
  return min + clamped;
}

export function TickRuler({
  label,
  min,
  max,
  value,
  onChange,
  unit,
  ariaLabel,
  invalid = false,
  compact = false,
}: {
  label?: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
  unit: string | ((value: number) => string);
  ariaLabel: string;
  invalid?: boolean;
  compact?: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const userScrollingRef = useRef(false);
  const placedRef = useRef(false);
  const gestureStartRef = useRef<number | null>(null);
  const scrollEndTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressTimerRef = useRef<number | null>(null);
  const lastEmittedRef = useRef(value);
  const suppressRef = useRef(false);
  const [containerWidth, setContainerWidth] = useState(0);
  const [display, setDisplay] = useState(value);

  const safeMax = Math.max(min, max);
  const unitText = typeof unit === "string" ? unit : unit(display);
  const edgePadding =
    containerWidth > 0 ? containerWidth / 2 - ITEM_WIDTH_PX / 2 : 0;
  const ticks = Array.from(
    { length: safeMax - min + 1 },
    (_, index) => min + index,
  );

  const read = useCallback((): number => {
    const el = scrollRef.current;
    if (!el) {
      return min;
    }
    return readRulerValue(el.scrollLeft, ITEM_WIDTH_PX, min, safeMax);
  }, [min, safeMax]);

  const scrollTo = useCallback(
    (next: number, behavior: ScrollBehavior) => {
      const el = scrollRef.current;
      if (!el) {
        return;
      }
      suppressRef.current = true;
      el.scrollTo({ left: (next - min) * ITEM_WIDTH_PX, behavior });
      if (suppressTimerRef.current != null) {
        window.clearTimeout(suppressTimerRef.current);
      }
      suppressTimerRef.current = window.setTimeout(() => {
        suppressTimerRef.current = null;
        suppressRef.current = false;
      }, 50);
    },
    [min],
  );

  const publish = useCallback(
    (next: number) => {
      const clamped = Math.min(Math.max(next, min), safeMax);
      setDisplay(clamped);
      if (lastEmittedRef.current === clamped) {
        return;
      }
      lastEmittedRef.current = clamped;
      onChange(clamped);
    },
    [min, onChange, safeMax],
  );

  const finishScroll = useCallback(() => {
    if (suppressRef.current) {
      return;
    }
    const wasUser = userScrollingRef.current;
    userScrollingRef.current = false;
    const next = read();
    const start = gestureStartRef.current;
    gestureStartRef.current = null;
    publish(next);
    if (wasUser && start != null && start !== next) {
      haptic("tick");
    }
  }, [publish, read]);

  const scheduleFinish = useCallback(() => {
    if (scrollEndTimerRef.current != null) {
      clearTimeout(scrollEndTimerRef.current);
    }
    scrollEndTimerRef.current = setTimeout(() => finishScroll(), 80);
  }, [finishScroll]);

  const nudge = useCallback(
    (delta: number) => {
      const next = Math.min(Math.max(display + delta, min), safeMax);
      if (next === display) {
        return;
      }
      userScrollingRef.current = false;
      gestureStartRef.current = null;
      scrollTo(next, "auto");
      if (lastEmittedRef.current !== next) {
        lastEmittedRef.current = next;
        haptic("tick");
        onChange(next);
      }
      setDisplay(next);
    },
    [display, min, onChange, safeMax, scrollTo],
  );

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(() => {
      setContainerWidth(el.clientWidth);
    });
    observer.observe(el);
    setContainerWidth(el.clientWidth);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (containerWidth === 0 || userScrollingRef.current) {
      return;
    }
    if (!placedRef.current) {
      scrollTo(value, "auto");
      lastEmittedRef.current = value;
      placedRef.current = true;
      setDisplay(value);
      return;
    }
    if (lastEmittedRef.current === value) {
      return;
    }
    scrollTo(value, "auto");
    lastEmittedRef.current = value;
    setDisplay(value);
  }, [containerWidth, scrollTo, value]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) {
      return;
    }
    const onScrollEnd = () => finishScroll();
    el.addEventListener("scrollend", onScrollEnd);
    return () => el.removeEventListener("scrollend", onScrollEnd);
  }, [finishScroll]);

  useEffect(() => {
    return () => {
      if (scrollEndTimerRef.current != null) {
        clearTimeout(scrollEndTimerRef.current);
      }
      if (suppressTimerRef.current != null) {
        window.clearTimeout(suppressTimerRef.current);
      }
    };
  }, []);

  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <p className="text-center text-sm font-medium text-muted-foreground">
          {label}
        </p>
      ) : null}
      <div className={cn("flex flex-col", compact ? "gap-2" : "gap-3")}>
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Уменьшить на 1"
            disabled={display <= min}
            className="flex size-9 items-center justify-center rounded-full bg-muted/65 text-lg font-medium text-foreground transition-transform active:scale-92 disabled:opacity-30 motion-reduce:transition-none"
            onClick={() => nudge(-1)}
          >
            −
          </button>
          <div
            className={cn(
              "flex min-w-[7.5rem] items-baseline justify-center gap-1.5",
              invalid && "text-destructive",
            )}
            aria-live="polite"
          >
            <span className="font-num text-5xl font-bold">{display}</span>
            <span className="text-base font-medium text-muted-foreground">
              {unitText}
            </span>
          </div>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Увеличить на 1"
            disabled={display >= safeMax}
            className="flex size-9 items-center justify-center rounded-full bg-muted/65 text-lg font-medium text-foreground transition-transform active:scale-92 disabled:opacity-30 motion-reduce:transition-none"
            onClick={() => nudge(1)}
          >
            +
          </button>
        </div>

        <div
          className={cn(
            "surface-inset relative w-full overflow-hidden",
            compact ? "h-16" : "h-24",
          )}
        >
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-center"
            aria-hidden
          >
            <div className="h-0 w-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-primary" />
            <div
              className={cn(
                "w-[2.5px] rounded-full bg-primary shadow-[0_0_8px_color-mix(in_oklab,var(--primary)_45%,transparent)]",
                compact ? "h-11" : "h-15",
              )}
            />
          </div>

          <div
            ref={scrollRef}
            role="slider"
            aria-label={ariaLabel}
            aria-valuemin={min}
            aria-valuemax={safeMax}
            aria-valuenow={display}
            aria-valuetext={`${display} ${unitText}`}
            aria-invalid={invalid || undefined}
            tabIndex={0}
            className="h-full w-full touch-pan-x overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [mask-image:linear-gradient(90deg,transparent,black_18%,black_82%,transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{ scrollSnapType: "x mandatory" }}
            onScroll={() => {
              if (suppressRef.current) {
                return;
              }
              if (gestureStartRef.current == null) {
                gestureStartRef.current = lastEmittedRef.current;
              }
              userScrollingRef.current = true;
              publish(read());
              scheduleFinish();
            }}
            onPointerDown={() => {
              userScrollingRef.current = true;
              if (gestureStartRef.current == null) {
                gestureStartRef.current = lastEmittedRef.current;
              }
            }}
            onPointerUp={scheduleFinish}
            onPointerCancel={finishScroll}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
                event.preventDefault();
                nudge(-1);
              }
              if (event.key === "ArrowRight" || event.key === "ArrowUp") {
                event.preventDefault();
                nudge(1);
              }
            }}
          >
            <div
              className="flex h-full items-center"
              style={{
                paddingLeft: edgePadding,
                paddingRight: edgePadding,
              }}
            >
              {ticks.map((tick) => {
                const major = tick % 10 === 0;
                const mid = tick % 5 === 0;
                return (
                  <div
                    key={tick}
                    className="relative flex h-full shrink-0 flex-col items-center justify-center"
                    style={{
                      width: ITEM_WIDTH_PX,
                      scrollSnapAlign: "center",
                    }}
                  >
                    <div
                      className={cn(
                        "w-0.5 rounded-full bg-foreground",
                        major
                          ? "h-9 opacity-85"
                          : mid
                            ? "h-6 opacity-45"
                            : "h-3.5 opacity-25",
                      )}
                    />
                    {major && !compact ? (
                      <span
                        aria-hidden
                        className="font-num pointer-events-none absolute bottom-1.5 text-[10px] leading-none text-muted-foreground/80"
                      >
                        {tick}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
