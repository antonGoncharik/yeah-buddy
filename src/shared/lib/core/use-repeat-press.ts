"use client";

import { useEffect, useRef } from "react";

const INITIAL_DELAY_MS = 340;
const SLOW_INTERVAL_MS = 115;
const FAST_INTERVAL_MS = 65;
const ACCEL_STEPS = 6;

export function useRepeatPress(onStep: () => void, disabled = false) {
  const onStepRef = useRef(onStep);
  onStepRef.current = onStep;
  const timerRef = useRef<number | null>(null);
  const repeatedRef = useRef(false);
  const stepsRef = useRef(0);

  function stop() {
    if (timerRef.current != null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    stepsRef.current = 0;
  }

  useEffect(() => {
    return () => {
      if (timerRef.current != null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      stepsRef.current = 0;
    };
  }, []);

  function scheduleNext() {
    const delay =
      stepsRef.current >= ACCEL_STEPS ? FAST_INTERVAL_MS : SLOW_INTERVAL_MS;
    timerRef.current = window.setTimeout(() => {
      repeatedRef.current = true;
      stepsRef.current += 1;
      onStepRef.current();
      scheduleNext();
    }, delay);
  }

  return {
    onPointerDown: (event: React.PointerEvent) => {
      if (disabled || event.button !== 0) {
        return;
      }
      repeatedRef.current = false;
      stop();
      timerRef.current = window.setTimeout(() => {
        repeatedRef.current = true;
        stepsRef.current = 1;
        onStepRef.current();
        scheduleNext();
      }, INITIAL_DELAY_MS);
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onPointerLeave: stop,
    onClick: () => {
      if (disabled) {
        return;
      }
      if (repeatedRef.current) {
        repeatedRef.current = false;
        return;
      }
      onStepRef.current();
    },
  };
}
