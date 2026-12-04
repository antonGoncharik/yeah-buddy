"use client";

import { Trash2 } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";

const REVEAL_WIDTH = 68;
const SNAP_THRESHOLD = 38;
const COMMIT_THRESHOLD = 132;
const RIGHT_COMMIT_THRESHOLD = 76;
const FLICK_VELOCITY = 0.55;

const openRowListeners = new Set<(openedId: string) => void>();

function notifyRowOpened(openedId: string) {
  for (const listener of openRowListeners) {
    listener(openedId);
  }
}

export function SwipeToDeleteRow({
  children,
  onDelete,
  deleteLabel = "Удалить",
  onSwipeRight,
  swipeRightLabel,
  swipeRightIcon,
  className,
}: {
  children: ReactNode;
  onDelete?: () => void;
  deleteLabel?: string;
  onSwipeRight?: () => void;
  swipeRightLabel?: string;
  swipeRightIcon?: ReactNode;
  className?: string;
}) {
  const rowId = useId();
  const [offsetX, setOffsetX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const gestureRef = useRef<{
    startX: number;
    startY: number;
    baseX: number;
    lastX: number;
    lastTime: number;
    currentX: number;
    velocityX: number;
    locked: "x" | "y" | null;
    crossedLeft: boolean;
    crossedRight: boolean;
  } | null>(null);

  useEffect(() => {
    const listener = (openedId: string) => {
      if (openedId !== rowId) {
        setOffsetX(0);
      }
    };
    openRowListeners.add(listener);
    return () => {
      openRowListeners.delete(listener);
    };
  }, [rowId]);

  if (!onDelete && !onSwipeRight) {
    return <div className={className}>{children}</div>;
  }

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    if (!touch || touch.clientX < 20) {
      return;
    }
    const now = performance.now();
    gestureRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      baseX: offsetX,
      lastX: touch.clientX,
      lastTime: now,
      currentX: offsetX,
      velocityX: 0,
      locked: null,
      crossedLeft: false,
      crossedRight: false,
    };
  }

  function handleTouchMove(event: React.TouchEvent<HTMLDivElement>) {
    const state = gestureRef.current;
    const touch = event.touches[0];
    if (!state || !touch) {
      return;
    }
    const dx = touch.clientX - state.startX;
    const dy = touch.clientY - state.startY;

    if (state.locked == null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
        return;
      }
      state.locked = Math.abs(dx) > Math.abs(dy) * 1.25 ? "x" : "y";
      if (state.locked === "x") {
        setDragging(true);
        notifyRowOpened(rowId);
      }
    }

    if (state.locked !== "x") {
      return;
    }

    event.stopPropagation();

    const now = performance.now();
    const dt = Math.max(1, now - state.lastTime);
    state.velocityX = (touch.clientX - state.lastX) / dt;
    state.lastX = touch.clientX;
    state.lastTime = now;

    const raw = state.baseX + dx;
    let clamped: number;
    if (raw > 0) {
      clamped = onSwipeRight
        ? raw > RIGHT_COMMIT_THRESHOLD
          ? RIGHT_COMMIT_THRESHOLD + (raw - RIGHT_COMMIT_THRESHOLD) * 0.28
          : raw
        : raw * 0.15;
    } else {
      clamped = onDelete
        ? raw < -COMMIT_THRESHOLD
          ? -COMMIT_THRESHOLD + (raw + COMMIT_THRESHOLD) * 0.35
          : raw
        : raw * 0.15;
    }

    state.currentX = clamped;

    const pastLeft = Boolean(onDelete) && clamped <= -COMMIT_THRESHOLD;
    if (pastLeft && !state.crossedLeft) {
      state.crossedLeft = true;
      haptic("tick");
    } else if (!pastLeft && state.crossedLeft) {
      state.crossedLeft = false;
    }

    const pastRight =
      Boolean(onSwipeRight) && clamped >= RIGHT_COMMIT_THRESHOLD;
    if (pastRight && !state.crossedRight) {
      state.crossedRight = true;
      haptic("tick");
    } else if (!pastRight && state.crossedRight) {
      state.crossedRight = false;
    }

    setOffsetX(clamped);
  }

  function finishTouch() {
    const state = gestureRef.current;
    gestureRef.current = null;
    if (state?.locked !== "x") {
      setDragging(false);
      return;
    }
    setDragging(false);

    const finalX = state.currentX;

    if (
      onSwipeRight &&
      (finalX >= RIGHT_COMMIT_THRESHOLD ||
        (finalX > 36 && state.velocityX >= FLICK_VELOCITY))
    ) {
      setOffsetX(0);
      haptic("tap");
      onSwipeRight();
      return;
    }

    if (onDelete && finalX <= -COMMIT_THRESHOLD) {
      setOffsetX(0);
      haptic("tap");
      onDelete();
      return;
    }

    if (
      onDelete &&
      (finalX <= -SNAP_THRESHOLD ||
        (finalX < -20 && state.velocityX <= -FLICK_VELOCITY))
    ) {
      if (state.baseX === 0) {
        haptic("tick");
      }
      setOffsetX(-REVEAL_WIDTH);
      return;
    }

    setOffsetX(0);
  }

  const revealedLeft = Boolean(onDelete) && offsetX < -4;
  const armedLeft = Boolean(onDelete) && offsetX <= -COMMIT_THRESHOLD;
  const revealedRight = Boolean(onSwipeRight) && offsetX > 4;
  const armedRight = Boolean(onSwipeRight) && offsetX >= RIGHT_COMMIT_THRESHOLD;

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {onSwipeRight ? (
        <div
          aria-hidden={!revealedRight || undefined}
          className={cn(
            "pointer-events-none absolute inset-y-1 left-0 flex items-center justify-start rounded-xl px-3.5 transition-opacity duration-150",
            revealedRight ? "opacity-100" : "opacity-0",
            armedRight
              ? "bg-primary text-primary-foreground"
              : "bg-primary/14 text-primary",
          )}
          style={{ width: `${Math.max(REVEAL_WIDTH, Math.abs(offsetX))}px` }}
        >
          <span
            className={cn(
              "inline-flex items-center gap-1.5 text-xs font-semibold transition-transform duration-150",
              armedRight && "scale-105",
            )}
          >
            {swipeRightIcon}
            {swipeRightLabel ? <span>{swipeRightLabel}</span> : null}
          </span>
        </div>
      ) : null}

      {onDelete ? (
        <div
          aria-hidden={!revealedLeft || undefined}
          className={cn(
            "absolute inset-y-1 right-0 flex items-center justify-end rounded-xl transition-opacity duration-150",
            revealedLeft ? "opacity-100" : "pointer-events-none opacity-0",
          )}
          style={{ width: `${Math.max(REVEAL_WIDTH, Math.abs(offsetX))}px` }}
        >
          <button
            type="button"
            tabIndex={revealedLeft ? 0 : -1}
            aria-label={deleteLabel}
            className={cn(
              "flex h-full w-full items-center justify-end rounded-xl px-4 text-white transition-colors",
              armedLeft
                ? "bg-destructive"
                : "bg-destructive/90 hover:bg-destructive",
            )}
            onClick={() => {
              setOffsetX(0);
              haptic("tap");
              onDelete();
            }}
          >
            <Trash2
              className={cn(
                "size-4 transition-transform duration-150",
                armedLeft && "scale-115",
              )}
              aria-hidden
            />
          </button>
        </div>
      ) : null}

      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={finishTouch}
        onTouchCancel={finishTouch}
        onClickCapture={(event) => {
          if (offsetX <= -SNAP_THRESHOLD) {
            event.preventDefault();
            event.stopPropagation();
            setOffsetX(0);
          }
        }}
        className={cn(
          "relative touch-pan-y bg-card",
          !dragging &&
            "transition-transform duration-250 ease-[var(--ease-out-soft)] motion-reduce:transition-none",
        )}
        style={
          offsetX !== 0
            ? { transform: `translate3d(${offsetX}px, 0, 0)` }
            : undefined
        }
      >
        {children}
        {onDelete ? (
          <button
            type="button"
            className="sr-only focus:not-sr-only focus:absolute focus:top-1/2 focus:right-1 focus:z-10 focus:-translate-y-1/2 focus:rounded-lg focus:bg-destructive focus:px-2.5 focus:py-1 focus:text-xs focus:font-semibold focus:text-white"
            onClick={() => {
              haptic("tap");
              onDelete();
            }}
          >
            {deleteLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}
