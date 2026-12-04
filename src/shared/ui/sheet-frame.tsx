"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";

const DISMISS_DISTANCE = 92;
const DISMISS_VELOCITY = 0.65;

export function SheetFrame({
  title,
  label,
  headerAction,
  onCancel,
  children,
}: {
  title?: string;
  label?: string;
  headerAction?: React.ReactNode;
  onCancel: () => void;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;
  const accessibleName = title ?? label ?? "Меню";

  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStateRef = useRef<{
    pointerId: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
    ticked: boolean;
  } | null>(null);

  useEffect(() => {
    const panel = panelRef.current;
    const field = panel?.querySelector<HTMLElement>(
      "input:not([disabled]), textarea:not([disabled])",
    );
    if (field) {
      if (document.activeElement !== field) {
        field.focus({ preventScroll: true });
      }
    } else if (document.activeElement !== panel) {
      panel?.focus({ preventScroll: true });
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCancelRef.current();
        return;
      }
      if (event.key !== "Tab") {
        return;
      }
      const panel = panelRef.current;
      if (!panel) {
        return;
      }
      const nodes = panel.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      const focusable = [...nodes].filter(
        (node) => !node.hasAttribute("disabled") && node.tabIndex !== -1,
      );
      if (focusable.length === 0) {
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  function onHandlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    const now = performance.now();
    dragStateRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      lastY: event.clientY,
      lastTime: now,
      velocityY: 0,
      ticked: false,
    };
    setDragging(true);
  }

  function onHandlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== event.pointerId) {
      return;
    }
    const now = performance.now();
    const dt = Math.max(1, now - state.lastTime);
    state.velocityY = (event.clientY - state.lastY) / dt;
    state.lastY = event.clientY;
    state.lastTime = now;

    const raw = event.clientY - state.startY;
    const damped = raw < 0 ? raw * 0.16 : raw;
    if (damped >= DISMISS_DISTANCE && !state.ticked) {
      state.ticked = true;
      haptic("tick");
    } else if (damped < DISMISS_DISTANCE && state.ticked) {
      state.ticked = false;
    }
    setDragY(damped);
  }

  function onHandlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== event.pointerId) {
      return;
    }
    dragStateRef.current = null;
    setDragging(false);

    const shouldDismiss =
      dragY >= DISMISS_DISTANCE ||
      (dragY > 24 && state.velocityY >= DISMISS_VELOCITY);
    if (shouldDismiss) {
      setDragY(0);
      onCancelRef.current();
      return;
    }
    setDragY(0);
  }

  const backdropFade =
    dragY > 0 ? Math.max(0.2, 1 - Math.min(dragY / 260, 0.8)) : 1;

  const frame = (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        className="absolute inset-0 animate-fade bg-black/45 backdrop-blur-[2px] transition-opacity duration-200"
        style={dragY > 0 ? { opacity: backdropFade } : undefined}
        aria-label="Закрыть"
        onClick={onCancel}
      />
      <div className="pointer-events-none absolute inset-x-0 top-[var(--app-visual-top,0px)] bottom-[var(--app-fixed-bottom,0px)] flex items-end justify-center pt-[max(0.75rem,var(--app-safe-top))] sm:items-center sm:p-6">
        <div
          ref={panelRef}
          data-sheet-panel
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          aria-label={title ? undefined : accessibleName}
          tabIndex={-1}
          style={
            dragY !== 0
              ? { transform: `translate3d(0, ${dragY}px, 0)` }
              : undefined
          }
          className={cn(
            "card-surface animate-rise pointer-events-auto relative z-10 mx-auto flex max-h-full w-full max-w-lg flex-col overflow-y-auto overscroll-contain px-4 pt-1.5 outline-none sm:max-h-[min(42rem,calc(100dvh-3rem))] sm:px-5 sm:pt-5",
            !dragging &&
              "transition-transform duration-300 ease-[var(--ease-spring)] motion-reduce:transition-none",
          )}
        >
          <div
            aria-hidden
            data-sheet-handle
            onPointerDown={onHandlePointerDown}
            onPointerMove={onHandlePointerMove}
            onPointerUp={onHandlePointerUp}
            onPointerCancel={onHandlePointerUp}
            className="-mx-4 flex shrink-0 cursor-grab touch-none flex-col items-center pt-1 pb-2 active:cursor-grabbing sm:hidden"
          >
            <span className="h-1 w-9 rounded-full bg-border/90" />
          </div>
          {title || headerAction ? (
            <div
              data-sheet-header
              className="mb-2.5 flex shrink-0 items-center justify-between gap-2.5"
            >
              {title ? (
                <p
                  id={titleId}
                  className={cn(
                    "min-w-0 flex-1 text-base font-semibold tracking-tight leading-snug sm:text-lg",
                    headerAction ? "truncate" : "line-clamp-3 break-words",
                  )}
                >
                  {title}
                </p>
              ) : (
                <span />
              )}
              {headerAction ? (
                <div className="shrink-0">{headerAction}</div>
              ) : null}
            </div>
          ) : null}
          <div data-sheet-body className="flex min-h-0 shrink flex-col gap-2">
            {children}
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") {
    return frame;
  }

  return createPortal(frame, document.body);
}
