"use client";

import { useRef } from "react";
import { shareBodyCompareCard } from "@/entities/body";
import { formatIsoDate } from "@/entities/day";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import type { BodyPhotoWithUrl } from "./use-body-timeline";

export function BodyTimelineCompareView({
  thenPhoto,
  nowPhoto,
  wipe,
  onWipe,
  caption,
  sharing,
  onSharing,
  onShareError,
}: {
  thenPhoto: BodyPhotoWithUrl;
  nowPhoto: BodyPhotoWithUrl;
  wipe: number;
  onWipe: (value: number) => void;
  caption: string | null;
  sharing: boolean;
  onSharing: (value: boolean) => void;
  onShareError: (message: string) => void;
}) {
  const thenLabel = formatIsoDate(thenPhoto.date, "d MMM");
  const nowLabel = formatIsoDate(nowPhoto.date, "d MMM");
  const frameRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    locked: "x" | "y" | null;
    lastMidCrossed: boolean;
  } | null>(null);

  function updateFromClientX(clientX: number, prevWipe: number) {
    const el = frameRef.current;
    if (!el) {
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }
    const raw = Math.round(((clientX - rect.left) / rect.width) * 100);
    const next = Math.min(100, Math.max(0, raw));
    if (
      (prevWipe < 50 && next >= 50) ||
      (prevWipe > 50 && next <= 50) ||
      (prevWipe !== 0 && next === 0) ||
      (prevWipe !== 100 && next === 100)
    ) {
      haptic("tick");
    }
    onWipe(next);
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={frameRef}
        role="slider"
        tabIndex={0}
        aria-label="Тогда и сейчас"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={wipe}
        aria-valuetext={`Сейчас ${wipe}%`}
        className="relative aspect-[3/4] touch-pan-y select-none overflow-hidden rounded-[20px] bg-muted ring-1 ring-inset ring-foreground/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        onPointerDown={(event) => {
          gestureRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            locked: null,
            lastMidCrossed: false,
          };
          updateFromClientX(event.clientX, wipe);
        }}
        onPointerMove={(event) => {
          const gesture = gestureRef.current;
          if (!gesture || gesture.pointerId !== event.pointerId) {
            return;
          }
          if (gesture.locked == null) {
            const dx = Math.abs(event.clientX - gesture.startX);
            const dy = Math.abs(event.clientY - gesture.startY);
            if (dy > 8 && dy > dx) {
              gesture.locked = "y";
              return;
            }
            if (dx > 5) {
              gesture.locked = "x";
              try {
                event.currentTarget.setPointerCapture(event.pointerId);
              } catch {
                // ignore if lost
              }
            }
          }
          if (gesture.locked === "y") {
            return;
          }
          updateFromClientX(event.clientX, wipe);
        }}
        onPointerUp={() => {
          gestureRef.current = null;
        }}
        onPointerCancel={() => {
          gestureRef.current = null;
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
            event.preventDefault();
            const next = Math.max(0, wipe - 5);
            haptic("tick");
            onWipe(next);
          } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
            event.preventDefault();
            const next = Math.min(100, wipe + 5);
            haptic("tick");
            onWipe(next);
          }
        }}
      >
        {/* biome-ignore lint/performance/noImgElement: local body photo, not a remote asset */}
        <img
          src={thenPhoto.url}
          alt={`Тогда, ${thenLabel}`}
          draggable={false}
          className="pointer-events-none absolute inset-0 size-full object-cover"
        />
        {/* biome-ignore lint/performance/noImgElement: local body photo, not a remote asset */}
        <img
          src={nowPhoto.url}
          alt={`Сейчас, ${nowLabel}`}
          draggable={false}
          className="pointer-events-none absolute inset-0 size-full object-cover"
          style={{ clipPath: `inset(0 ${100 - wipe}% 0 0)` }}
        />

        <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-md">
          Сейчас · {nowLabel}
        </span>
        <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-md">
          Тогда · {thenLabel}
        </span>

        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 z-10 -translate-x-1/2"
          style={{ left: `${wipe}%` }}
        >
          <div className="h-full w-0.5 bg-white/90 shadow-[0_0_8px_rgba(0,0,0,0.45)]" />
          <div className="absolute top-1/2 left-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-black/55 text-white shadow-lg backdrop-blur-md">
            <svg
              aria-hidden
              viewBox="0 0 20 20"
              className="size-4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7.5 6L3.5 10L7.5 14" />
              <path d="M12.5 6L16.5 10L12.5 14" />
            </svg>
          </div>
        </div>
      </div>
      {caption ? <p className="text-base leading-snug">{caption}</p> : null}
      <Button
        type="button"
        variant="outline"
        className="min-h-11 self-start"
        disabled={sharing}
        onClick={() => {
          onSharing(true);
          void shareBodyCompareCard(
            thenPhoto.url,
            nowPhoto.url,
            thenLabel,
            nowLabel,
            caption ?? `${thenLabel} и ${nowLabel}`,
          )
            .catch(() => {
              haptic("error");
              onShareError("Карточка не собралась.");
            })
            .finally(() => onSharing(false));
        }}
      >
        {sharing ? "Собираю…" : "Карточка для сторис"}
      </Button>
    </div>
  );
}
