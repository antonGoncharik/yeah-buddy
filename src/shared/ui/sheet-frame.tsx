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
  onCancel,
  children,
}: {
  title?: string;
  label?: string;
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
        field.focus();
      }
    } else if (document.activeElement !== panel) {
      panel?.focus();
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
    <div className="fixed inset-0 z-50 flex items-end justify-center pb-[calc(var(--app-fixed-bottom)+var(--app-nav-clearance))] sm:items-center sm:pb-0">
      <button
        type="button"
        className="absolute inset-0 animate-fade bg-black/45 backdrop-blur-[2px] transition-opacity duration-200"
        style={dragY > 0 ? { opacity: backdropFade } : undefined}
        aria-label="Закрыть"
        onClick={onCancel}
      />
      <div
        ref={panelRef}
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
          "card-surface animate-rise relative z-10 mx-auto max-h-[min(32rem,calc(100dvh-var(--app-fixed-bottom)-var(--app-nav-clearance)-1.5rem))] w-full max-w-lg overflow-y-auto rounded-t-[1.75rem] px-5 pt-2 pb-5 outline-none sm:mb-10 sm:max-h-[min(32rem,calc(100dvh-3rem))] sm:rounded-[1.75rem] sm:pt-6",
          !dragging &&
            "transition-transform duration-300 ease-[var(--ease-spring)] motion-reduce:transition-none",
        )}
      >
        <div
          aria-hidden
          onPointerDown={onHandlePointerDown}
          onPointerMove={onHandlePointerMove}
          onPointerUp={onHandlePointerUp}
          onPointerCancel={onHandlePointerUp}
          className="-mx-5 flex cursor-grab touch-none flex-col items-center pt-1.5 pb-3 active:cursor-grabbing sm:hidden"
        >
          <span className="h-1.5 w-10 rounded-full bg-border/90" />
        </div>
        {title ? (
          <p
            id={titleId}
            className="text-lg font-semibold tracking-tight leading-snug"
          >
            {title}
          </p>
        ) : null}
        <div
          className={
            title ? "mt-4 flex flex-col gap-2.5" : "flex flex-col gap-2.5"
          }
        >
          {children}
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") {
    return frame;
  }

  return createPortal(frame, document.body);
}
