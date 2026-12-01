"use client";

import { Trash2 } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";

const REVEAL_WIDTH = 68;
const SNAP_THRESHOLD = 38;
const COMMIT_THRESHOLD = 132;

export function SwipeToDeleteRow({
  children,
  onDelete,
  deleteLabel = "Удалить",
  className,
}: {
  children: ReactNode;
  onDelete?: () => void;
  deleteLabel?: string;
  className?: string;
}) {
  const [offsetX, setOffsetX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const gestureRef = useRef<{
    startX: number;
    startY: number;
    baseX: number;
    locked: "x" | "y" | null;
    crossedCommit: boolean;
  } | null>(null);

  if (!onDelete) {
    return <div className={className}>{children}</div>;
  }

  function handleTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    const touch = event.touches[0];
    if (!touch) {
      return;
    }
    gestureRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      baseX: offsetX,
      locked: null,
      crossedCommit: false,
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
      }
    }

    if (state.locked !== "x") {
      return;
    }

    const raw = state.baseX + dx;
    const clamped =
      raw > 0
        ? raw * 0.15
        : raw < -COMMIT_THRESHOLD
          ? -COMMIT_THRESHOLD + (raw + COMMIT_THRESHOLD) * 0.35
          : raw;

    const pastCommit = clamped <= -COMMIT_THRESHOLD;
    if (pastCommit && !state.crossedCommit) {
      state.crossedCommit = true;
      haptic("tick");
    } else if (!pastCommit && state.crossedCommit) {
      state.crossedCommit = false;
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

    if (offsetX <= -COMMIT_THRESHOLD) {
      setOffsetX(0);
      haptic("tap");
      onDelete?.();
      return;
    }

    if (offsetX <= -SNAP_THRESHOLD) {
      if (state.baseX === 0) {
        haptic("tick");
      }
      setOffsetX(-REVEAL_WIDTH);
      return;
    }

    setOffsetX(0);
  }

  const revealed = offsetX < -4;
  const armed = offsetX <= -COMMIT_THRESHOLD;

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <div
        aria-hidden={!revealed || undefined}
        className={cn(
          "absolute inset-y-1 right-0 flex items-center justify-end rounded-xl transition-opacity duration-150",
          revealed ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        style={{ width: `${Math.max(REVEAL_WIDTH, Math.abs(offsetX))}px` }}
      >
        <button
          type="button"
          tabIndex={revealed ? 0 : -1}
          aria-label={deleteLabel}
          className={cn(
            "flex h-full w-full items-center justify-end rounded-xl px-4 text-white transition-colors",
            armed ? "bg-destructive" : "bg-destructive/90 hover:bg-destructive",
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
              armed && "scale-115",
            )}
            aria-hidden
          />
        </button>
      </div>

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
          "relative bg-card",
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
      </div>
    </div>
  );
}
