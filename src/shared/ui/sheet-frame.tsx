"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/shared/lib/core";
import { useOverlayBack } from "@/shared/lib/navigation";
import { haptic } from "@/shared/lib/telegram";

const DISMISS_DISTANCE = 92;
const DISMISS_VELOCITY = 0.65;
const BODY_DRAG_SLOP = 10;
const DISMISS_ANIM_MS = 180;

export function SheetFrame({
  title,
  label,
  headerAction,
  footer,
  autoFocusField = false,
  onCancel,
  children,
}: {
  title?: string;
  label?: string;
  headerAction?: React.ReactNode;
  footer?: React.ReactNode;
  autoFocusField?: boolean;
  onCancel: () => void;
  children: React.ReactNode;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;
  const dismissOverlay = useOverlayBack(() => onCancelRef.current());
  const dismissRef = useRef(dismissOverlay);
  dismissRef.current = dismissOverlay;
  const accessibleName = title ?? label ?? "Меню";

  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [dismissing, setDismissing] = useState(false);
  const dismissTimerRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startY: number;
    startX: number;
    lastY: number;
    lastTime: number;
    currentY: number;
    velocityY: number;
    ticked: boolean;
    engaged: boolean;
    fromBody: boolean;
  } | null>(null);

  useEffect(() => {
    const panel = panelRef.current;
    const field = panel?.querySelector<HTMLElement>(
      autoFocusField
        ? "input:not([disabled]), textarea:not([disabled])"
        : "input[autofocus]:not([disabled]), textarea[autofocus]:not([disabled])",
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
        dismissRef.current();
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
      if (dismissTimerRef.current != null) {
        window.clearTimeout(dismissTimerRef.current);
      }
    };
  }, [autoFocusField]);

  function triggerDismiss() {
    if (dismissing) {
      onCancelRef.current();
      return;
    }
    setDismissing(true);
    dismissTimerRef.current = window.setTimeout(() => {
      dismissRef.current();
    }, DISMISS_ANIM_MS);
  }

  function startDrag(
    event: React.PointerEvent<HTMLDivElement>,
    fromBody: boolean,
  ) {
    if (event.button !== 0 || dismissing) {
      return;
    }
    if (fromBody) {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          "input, textarea, select, button, a, [role='button'], [data-no-sheet-drag], [role='slider']",
        )
      ) {
        return;
      }
      if ((bodyRef.current?.scrollTop ?? 0) > 1) {
        return;
      }
    } else {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const now = performance.now();
    dragStateRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startX: event.clientX,
      lastY: event.clientY,
      lastTime: now,
      currentY: 0,
      velocityY: 0,
      ticked: false,
      engaged: !fromBody,
      fromBody,
    };
    if (!fromBody) {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setDragging(true);
    }
  }

  function moveDrag(event: React.PointerEvent<HTMLDivElement>) {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== event.pointerId) {
      return;
    }
    const raw = event.clientY - state.startY;
    if (!state.engaged) {
      const dx = Math.abs(event.clientX - state.startX);
      if (raw < BODY_DRAG_SLOP) {
        if (raw < -BODY_DRAG_SLOP || dx > BODY_DRAG_SLOP) {
          dragStateRef.current = null;
        }
        return;
      }
      if ((bodyRef.current?.scrollTop ?? 0) > 1 || dx > raw * 0.8) {
        dragStateRef.current = null;
        return;
      }
      state.engaged = true;
      state.startY = event.clientY;
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setDragging(true);
      return;
    }

    const now = performance.now();
    const dt = Math.max(1, now - state.lastTime);
    state.velocityY = (event.clientY - state.lastY) / dt;
    state.lastY = event.clientY;
    state.lastTime = now;

    const damped = raw < 0 ? raw * 0.16 : raw;
    state.currentY = damped;
    if (damped >= DISMISS_DISTANCE && !state.ticked) {
      state.ticked = true;
      haptic("tick");
    } else if (damped < DISMISS_DISTANCE && state.ticked) {
      state.ticked = false;
    }
    setDragY(damped);
  }

  function endDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const state = dragStateRef.current;
    if (!state || state.pointerId !== event.pointerId) {
      return;
    }
    dragStateRef.current = null;
    if (!state.engaged) {
      return;
    }
    setDragging(false);

    const shouldDismiss =
      state.currentY >= DISMISS_DISTANCE ||
      (state.currentY > 24 && state.velocityY >= DISMISS_VELOCITY);
    if (shouldDismiss) {
      triggerDismiss();
      return;
    }
    setDragY(0);
  }

  const backdropFade = dismissing
    ? 0
    : dragY > 0
      ? Math.max(0.2, 1 - Math.min(dragY / 260, 0.8))
      : 1;

  const panelTransform = dismissing
    ? "translate3d(0, 100%, 0)"
    : dragY !== 0
      ? `translate3d(0, ${dragY}px, 0)`
      : undefined;

  const frame = (
    <div className="fixed inset-0 z-50">
      <button
        type="button"
        className={cn(
          "absolute inset-0 z-0 animate-fade bg-black/45 backdrop-blur-[2px] transition-opacity duration-200",
          dismissing && "pointer-events-none",
        )}
        style={dragY > 0 || dismissing ? { opacity: backdropFade } : undefined}
        aria-label="Закрыть"
        onClick={triggerDismiss}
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
          style={panelTransform ? { transform: panelTransform } : undefined}
          className={cn(
            "card-surface animate-rise pointer-events-auto relative z-10 mx-auto flex max-h-full w-full max-w-lg flex-col overflow-hidden px-4 pt-1.5 outline-none sm:max-h-[min(42rem,calc(100dvh-3rem))] sm:px-5 sm:pt-5",
            !dragging &&
              (dismissing
                ? "transition-transform duration-180 ease-[var(--ease-out-soft)] motion-reduce:transition-none"
                : "transition-transform duration-300 ease-[var(--ease-spring)] motion-reduce:transition-none"),
          )}
        >
          <div
            onPointerDown={(event) => startDrag(event, false)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="shrink-0 touch-none"
          >
            <div
              aria-hidden
              data-sheet-handle
              className="-mx-4 flex cursor-grab flex-col items-center pt-1 pb-2 active:cursor-grabbing sm:hidden"
            >
              <span className="h-1 w-9 rounded-full bg-border/90" />
            </div>
            {title || headerAction ? (
              <div
                data-sheet-header
                className="mb-2.5 flex items-center justify-between gap-2.5"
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
                  <div
                    className="shrink-0"
                    onPointerDown={(event) => event.stopPropagation()}
                  >
                    {headerAction}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
          <div
            ref={bodyRef}
            data-sheet-body
            onPointerDown={(event) => startDrag(event, true)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain"
          >
            {children}
          </div>
          {footer ? (
            <div
              data-sheet-footer
              className="mt-2 shrink-0 border-t border-border/40 pt-2"
            >
              {footer}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") {
    return frame;
  }

  return createPortal(frame, document.body);
}
