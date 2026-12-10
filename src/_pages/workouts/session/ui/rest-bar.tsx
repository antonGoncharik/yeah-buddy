"use client";

import { ChevronDown, ChevronUp, Disc3 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { REST_DONE_LABEL } from "@/entities/nutrition";
import { formatRestClock } from "@/entities/workout";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { SmoothCollapse } from "@/shared/ui/smooth-collapse";
import { BarSleevePreview } from "./bar-sleeve-preview";
import { RestLoadGame } from "./rest-load-game";
import { RestPlate } from "./rest-plate";

/** Longest countdown in this round, so adding time refills the plate. */
function heldRestSpan(
  memory: { round: number; span: number },
  round: number,
  left: number,
): { round: number; span: number } {
  if (memory.round !== round) {
    return { round, span: Math.max(left, 1) };
  }
  if (left > memory.span) {
    return { round, span: left };
  }
  return memory;
}

function RestPlateClock({
  left,
  round,
  done,
  phrase,
  plateKg,
}: {
  left: number;
  round: number;
  done: boolean;
  phrase: string;
  plateKg: number;
}) {
  const spanMemory = useRef({ round: -1, span: 1 });
  spanMemory.current = heldRestSpan(spanMemory.current, round, left);

  return (
    <RestPlate
      label={done ? phrase : formatRestClock(left)}
      fraction={done ? 0 : left / spanMemory.current.span}
      plateKg={plateKg}
      numeric={!done}
    />
  );
}

export function RestBar({
  left,
  targetKg,
  plates = null,
  nextLine = null,
  round,
  onAdd,
  onSubtract,
  onStop,
  onRestart,
  away = false,
}: {
  left: number;
  targetKg: number;
  plates?: readonly number[] | null;
  nextLine?: string | null;
  round: number;
  onAdd: () => void;
  onSubtract: () => void;
  onStop: () => void;
  onRestart: () => void;
  away?: boolean;
}) {
  const [gameOpen, setGameOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const gameRef = useRef<HTMLDivElement>(null);
  const swipeRef = useRef<number | null>(null);
  useEffect(() => {
    if (!gameOpen) {
      return;
    }
    const id = window.setTimeout(() => {
      const node = gameRef.current;
      const scroller = node?.closest("[data-rest-scroll]");
      if (scroller instanceof HTMLElement) {
        scroller.scrollTo({ top: scroller.scrollHeight });
      }
    }, 320);
    return () => window.clearTimeout(id);
  }, [gameOpen]);

  const plateKg = plates?.[0] ?? 20;
  const done = left === 0;
  const phrase = away ? "Отдых закончился" : REST_DONE_LABEL;
  const clock = done ? phrase : formatRestClock(left);

  if (collapsed) {
    return (
      <button
        type="button"
        data-rest-timer
        data-rest-collapsed
        aria-label="Развернуть отдых"
        className="flex h-12 w-full items-center justify-between gap-3 rounded-2xl border border-primary/15 bg-[color-mix(in_oklch,var(--primary)_13%,var(--card))] px-3 text-left"
        onClick={() => {
          haptic("tap");
          setCollapsed(false);
        }}
      >
        <p className="min-w-0 truncate text-base font-semibold">
          Отдых <span className="font-num">{clock}</span>
        </p>
        <ChevronUp className="size-5 shrink-0" aria-hidden />
      </button>
    );
  }

  return (
    <div
      data-rest-card
      className="card-surface flex h-[calc(100dvh-var(--app-bottom-nav-block)-6.5rem)] w-full flex-col overflow-hidden"
    >
      <div
        className="flex shrink-0 items-center justify-between gap-2 px-4 pt-3"
        onPointerDown={(event) => {
          swipeRef.current = event.clientY;
        }}
        onPointerUp={(event) => {
          const start = swipeRef.current;
          swipeRef.current = null;
          if (start != null && event.clientY - start > 48) {
            haptic("tick");
            setCollapsed(true);
          }
        }}
        onPointerCancel={() => {
          swipeRef.current = null;
        }}
      >
        <p
          data-rest-compact
          className="min-w-0 truncate text-base font-semibold"
        >
          Отдых <span className="font-num">{clock}</span>
        </p>
        <button
          type="button"
          aria-label="Свернуть отдых"
          className="flex size-11 items-center justify-center rounded-xl text-muted-foreground"
          onClick={() => {
            haptic("tap");
            setCollapsed(true);
          }}
        >
          <ChevronDown className="size-5" aria-hidden />
        </button>
      </div>
      <div
        data-rest-scroll
        className="flex min-h-0 flex-1 flex-col items-center gap-2 overflow-y-auto px-4 pt-4 pb-1"
      >
        <RestPlateClock
          left={left}
          round={round}
          done={done}
          phrase={phrase}
          plateKg={plateKg}
        />
        {plates && plates.length > 0 ? (
          <div className="flex w-full shrink-0 justify-center">
            <BarSleevePreview
              plates={plates}
              tight
              className="h-20 w-auto max-w-full text-foreground"
            />
          </div>
        ) : null}
        {nextLine ? (
          <p className="line-clamp-3 w-full shrink-0 text-center text-base leading-snug font-medium text-muted-foreground">
            {nextLine}
          </p>
        ) : null}
        {targetKg > 20 ? (
          <>
            <Button
              type="button"
              variant="ghost"
              aria-label="Собрать блины на штангу"
              aria-expanded={gameOpen}
              className={cn(
                "h-auto min-h-14 w-full shrink-0 py-3 text-base font-semibold whitespace-normal",
                gameOpen && "bg-primary/12 text-primary",
              )}
              onClick={() => {
                haptic("tick");
                setGameOpen((open) => !open);
              }}
            >
              <Disc3 className="size-6" aria-hidden />
              Собрать блины на штангу
            </Button>
            <SmoothCollapse open={gameOpen} className="w-full">
              <div ref={gameRef} className="w-full pb-1">
                <RestLoadGame key={round} targetKg={targetKg} />
              </div>
            </SmoothCollapse>
          </>
        ) : null}
      </div>
      <div
        data-rest-actions
        className="flex shrink-0 flex-col gap-3 border-t border-border/40 px-4 pt-3 pb-4"
      >
        {done ? (
          <>
            <Button
              type="button"
              className="h-20 w-full text-2xl font-semibold"
              onClick={onRestart}
            >
              Ещё раз
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-20 w-full text-2xl font-semibold"
              aria-label="Скрыть"
              onClick={onStop}
            >
              Скрыть
            </Button>
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="outline"
                className="font-num h-20 text-2xl font-semibold"
                onClick={onSubtract}
              >
                −30с
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="font-num h-20 text-2xl font-semibold"
                onClick={onAdd}
              >
                +30с
              </Button>
            </div>
            <Button
              type="button"
              variant="outline"
              className="h-20 w-full text-2xl font-semibold"
              aria-label="Стоп"
              onClick={onStop}
            >
              Стоп
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
