"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import {
  readWeightRulerKg,
  weightFromRulerIndex,
  weightRulerIndex,
  weightRulerSpanKg,
  weightRulerSteps,
} from "./weight-ruler";

const ITEM_WIDTH_PX = 16;

function nearly(left: number, right: number): boolean {
  return Math.abs(left - right) < 0.01;
}

export function SessionWeightRuler({
  kilograms,
  onKilograms,
}: {
  kilograms: number;
  onKilograms: (kilograms: number) => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const userScrollingRef = useRef(false);
  const gestureRef = useRef(false);
  const placedRef = useRef(false);
  const suppressRef = useRef(false);
  const lastEmittedRef = useRef(kilograms);
  const scrollEndTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressTimerRef = useRef<number | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  const span = weightRulerSpanKg(kilograms);
  const steps = weightRulerSteps(span);
  const edgePadding =
    containerWidth > 0 ? containerWidth / 2 - ITEM_WIDTH_PX / 2 : 0;
  const shown = weightFromRulerIndex(weightRulerIndex(kilograms, span));

  const read = useCallback((): number => {
    const el = scrollRef.current;
    if (!el) {
      return 0;
    }
    return readWeightRulerKg(el.scrollLeft, ITEM_WIDTH_PX, span);
  }, [span]);

  const scrollToKg = useCallback((kg: number, behavior: ScrollBehavior) => {
    const el = scrollRef.current;
    if (!el) {
      return;
    }
    suppressRef.current = true;
    const index = weightRulerIndex(kg, weightRulerSpanKg(kg));
    el.scrollTo({ left: index * ITEM_WIDTH_PX, behavior });
    if (suppressTimerRef.current != null) {
      window.clearTimeout(suppressTimerRef.current);
    }
    suppressTimerRef.current = window.setTimeout(() => {
      suppressTimerRef.current = null;
      suppressRef.current = false;
    }, 50);
  }, []);

  const publish = useCallback(
    (next: number) => {
      if (nearly(next, lastEmittedRef.current)) {
        return;
      }
      lastEmittedRef.current = next;
      haptic("tick");
      onKilograms(next);
    },
    [onKilograms],
  );

  const finishScroll = useCallback(() => {
    const dragged = gestureRef.current;
    userScrollingRef.current = false;
    gestureRef.current = false;
    if (!dragged || suppressRef.current) {
      return;
    }
    publish(read());
  }, [publish, read]);

  const scheduleFinish = useCallback(() => {
    if (scrollEndTimerRef.current != null) {
      clearTimeout(scrollEndTimerRef.current);
    }
    scrollEndTimerRef.current = setTimeout(() => finishScroll(), 80);
  }, [finishScroll]);

  const moveBy = useCallback(
    (direction: -1 | 1) => {
      const maxKg = weightRulerSpanKg(kilograms);
      const current = weightRulerIndex(kilograms, maxKg);
      const next = Math.min(
        Math.max(current + direction, 0),
        weightRulerSteps(maxKg),
      );
      const kg = weightFromRulerIndex(next);
      if (nearly(kg, kilograms)) {
        return;
      }
      userScrollingRef.current = false;
      haptic("tick");
      onKilograms(kg);
    },
    [kilograms, onKilograms],
  );

  useEffect(() => {
    const el = frameRef.current;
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
    const parked = weightFromRulerIndex(
      weightRulerIndex(kilograms, weightRulerSpanKg(kilograms)),
    );
    if (!placedRef.current) {
      scrollToKg(kilograms, "auto");
      lastEmittedRef.current = parked;
      placedRef.current = true;
      return;
    }
    if (
      nearly(lastEmittedRef.current, kilograms) ||
      nearly(lastEmittedRef.current, parked)
    ) {
      return;
    }
    scrollToKg(kilograms, "auto");
    lastEmittedRef.current = parked;
  }, [containerWidth, kilograms, scrollToKg]);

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
    <div
      ref={frameRef}
      className="surface-inset relative h-[3.5rem] min-h-[3.5rem] w-full min-w-0 max-w-full overflow-hidden [contain:inline-size]"
      data-weight-ruler
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-center"
        aria-hidden
      >
        <div className="h-0 w-0 border-x-[5px] border-t-[6px] border-x-transparent border-t-primary" />
        <div className="h-6 w-px rounded-full bg-primary" />
      </div>
      <div
        ref={scrollRef}
        role="slider"
        aria-label="Линейка веса"
        aria-valuemin={0}
        aria-valuemax={span}
        aria-valuenow={shown}
        aria-valuetext={`${shown} кг`}
        tabIndex={0}
        className="h-full w-full min-w-0 touch-pan-x overflow-x-auto overscroll-x-contain [-ms-overflow-style:none] [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ scrollSnapType: "x mandatory" }}
        onScroll={() => {
          if (suppressRef.current || !gestureRef.current) {
            return;
          }
          userScrollingRef.current = true;
          publish(read());
          scheduleFinish();
        }}
        onPointerDown={() => {
          gestureRef.current = true;
          userScrollingRef.current = true;
        }}
        onPointerUp={scheduleFinish}
        onPointerCancel={finishScroll}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
            event.preventDefault();
            moveBy(-1);
          }
          if (event.key === "ArrowRight" || event.key === "ArrowUp") {
            event.preventDefault();
            moveBy(1);
          }
        }}
      >
        <div
          className="flex h-full items-end"
          style={{ paddingLeft: edgePadding, paddingRight: edgePadding }}
        >
          {Array.from({ length: steps + 1 }, (_, index) => {
            const kg = weightFromRulerIndex(index);
            const major = kg % 10 === 0;
            const mid = kg % 5 === 0;
            return (
              <div
                key={kg}
                className="relative flex h-full shrink-0 flex-col items-center justify-end gap-1 pb-1"
                style={{ width: ITEM_WIDTH_PX, scrollSnapAlign: "center" }}
              >
                <div
                  className={cn(
                    "w-px rounded-full bg-foreground",
                    major && "h-5 opacity-70",
                    !major && mid && "h-3 opacity-40",
                    !major && !mid && "h-2 opacity-25",
                  )}
                />
                <span
                  aria-hidden
                  className={cn(
                    "font-num h-3 text-[10px] leading-none text-muted-foreground",
                    major ? "opacity-100" : "opacity-0",
                  )}
                >
                  {major ? kg : "0"}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
