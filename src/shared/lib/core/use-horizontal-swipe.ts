"use client";

import { useRef } from "react";

const EDGE_GUARD_PX = 24;

export function useHorizontalSwipe({
  onSwipeLeft,
  onSwipeRight,
  threshold = 52,
  enabled = true,
}: {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  threshold?: number;
  enabled?: boolean;
}) {
  const startRef = useRef<{
    x: number;
    y: number;
    time: number;
  } | null>(null);

  return {
    onTouchStart: (event: React.TouchEvent) => {
      if (!enabled || event.touches.length !== 1) {
        startRef.current = null;
        return;
      }
      const touch = event.touches[0];
      if (!touch || touch.clientX < EDGE_GUARD_PX) {
        startRef.current = null;
        return;
      }
      startRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: performance.now(),
      };
    },
    onTouchEnd: (event: React.TouchEvent) => {
      const start = startRef.current;
      startRef.current = null;
      if (!start || !enabled) {
        return;
      }
      const touch = event.changedTouches[0];
      if (!touch) {
        return;
      }
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      const dt = Math.max(1, performance.now() - start.time);
      if (dt > 650) {
        return;
      }
      if (Math.abs(dx) < threshold || Math.abs(dx) < Math.abs(dy) * 1.4) {
        return;
      }
      if (dx < 0) {
        onSwipeLeft?.();
      } else {
        onSwipeRight?.();
      }
    },
    onTouchCancel: () => {
      startRef.current = null;
    },
  };
}
