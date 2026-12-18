"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  cn,
  LOADING_LINES,
  loadingFlavor,
  loadingLine,
  nightLoadingLine,
  SPLASH_BEAT_ORDER,
  SPLASH_HOLD_MS,
  type SplashBeat,
  splashBeatProgress,
  YEAH_BUDDY_LINE,
} from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { useBootSplash } from "@/shared/ui/boot-splash";
import { Button } from "@/shared/ui/button";
import {
  BARBELL_VIEWBOX,
  BarbellMark,
  COOKIE_VIEWBOX,
  CookieMark,
  Doodle,
  DUMBBELL_VIEWBOX,
  DumbbellMark,
  MUG_VIEWBOX,
  MugMark,
} from "@/shared/ui/doodles";

const BEATS = [
  {
    key: "mug",
    mark: <MugMark />,
    viewBox: MUG_VIEWBOX,
    box: "size-12",
  },
  {
    key: "dumbbell",
    mark: <DumbbellMark />,
    viewBox: DUMBBELL_VIEWBOX,
    box: "h-9 w-auto",
    pull: "-ml-1.5",
  },
  {
    key: "cookie",
    mark: <CookieMark />,
    viewBox: COOKIE_VIEWBOX,
    box: "size-12",
    pull: "-ml-1.5",
  },
  {
    key: "barbell",
    mark: <BarbellMark />,
    viewBox: BARBELL_VIEWBOX,
    box: "h-9 w-auto",
  },
] as const;

export function ScreenLoading({
  title,
  splash = false,
  cover = false,
  plain = false,
  contained = false,
  embedded = false,
}: {
  title?: string;
  splash?: boolean;
  cover?: boolean;
  /** Без шутливых фраз — для обычной подгрузки экранов. */
  plain?: boolean;
  /** Cover a parent that is already positioned, instead of the viewport. */
  contained?: boolean;
  /** Sit in a bubble. Same doodles, no full-screen cover. */
  embedded?: boolean;
}) {
  const boot = useBootSplash();
  const flavor = loadingFlavor({ splash, title });
  const [line, setLine] = useState(LOADING_LINES[flavor][0] ?? "Загрузка…");
  const [splitTitle, setSplitTitle] = useState(false);
  const [beatStep, setBeatStep] = useState(0);
  const [beatLine, setBeatLine] = useState<string | null>(null);
  const holdRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (splash || boot == null) {
      return;
    }
    return boot.hold();
  }, [boot, splash]);

  useEffect(() => {
    if (beatLine || plain) {
      return;
    }
    setLine(
      flavor === "boot"
        ? (nightLoadingLine(Date.now()) ?? loadingLine(flavor, Date.now()))
        : loadingLine(flavor, Date.now()),
    );
  }, [beatLine, flavor, plain]);

  useEffect(() => {
    return () => {
      if (holdRef.current != null) {
        window.clearTimeout(holdRef.current);
      }
    };
  }, []);

  function startHold() {
    if (!splash || splitTitle) {
      return;
    }
    if (holdRef.current != null) {
      window.clearTimeout(holdRef.current);
    }
    holdRef.current = window.setTimeout(() => {
      holdRef.current = null;
      setSplitTitle(true);
    }, SPLASH_HOLD_MS);
  }

  function endHold() {
    if (holdRef.current != null) {
      window.clearTimeout(holdRef.current);
      holdRef.current = null;
    }
  }

  function tapBeat(key: SplashBeat) {
    if (!splash || beatLine) {
      return;
    }
    const next = splashBeatProgress(beatStep, key);
    setBeatStep(next);
    if (next >= SPLASH_BEAT_ORDER.length) {
      setBeatLine(YEAH_BUDDY_LINE);
      haptic("success");
      return;
    }
    haptic("tick");
  }

  if (!splash && boot?.active) {
    return null;
  }

  return (
    <div
      role="status"
      aria-label="Загрузка"
      className={cn(
        "pointer-events-none flex items-center justify-center",
        embedded
          ? "py-1"
          : contained
            ? "absolute inset-0 z-30"
            : "fixed inset-0 z-20",
        cover && !embedded && "bg-background/85",
      )}
    >
      <div
        className={cn(
          "flex flex-col items-center gap-4 text-muted-foreground",
          cover && "text-foreground",
        )}
      >
        {title ? (
          <p
            className={cn(
              "animate-fade font-semibold tracking-tight text-foreground",
              embedded ? "text-base" : "text-3xl",
              splash && "pointer-events-auto select-none",
            )}
            onPointerDown={splash ? startHold : undefined}
            onPointerUp={splash ? endHold : undefined}
            onPointerLeave={splash ? endHold : undefined}
            onPointerCancel={splash ? endHold : undefined}
          >
            {splash && splitTitle ? (
              <>
                <span className="block">Yeah.</span>
                <span className="block">Buddy.</span>
              </>
            ) : (
              title
            )}
          </p>
        ) : null}
        <div
          className={cn(
            "flex items-center gap-2",
            splash && "pointer-events-auto",
          )}
          aria-hidden
        >
          {BEATS.map((item, index) => {
            const beatClass = cn(
              "animate-loader-beat block",
              splash && "cursor-pointer",
              item.key === "mug" && "doodle-mug",
              "pull" in item && item.pull,
            );
            const beatStyle = { animationDelay: `${index * 0.22}s` };
            const doodle = (
              <Doodle className={item.box} viewBox={item.viewBox}>
                {item.mark}
              </Doodle>
            );
            if (splash) {
              return (
                <button
                  key={item.key}
                  type="button"
                  tabIndex={-1}
                  className={beatClass}
                  style={beatStyle}
                  onClick={() => tapBeat(item.key)}
                >
                  {doodle}
                </button>
              );
            }
            return (
              <span key={item.key} className={beatClass} style={beatStyle}>
                {doodle}
              </span>
            );
          })}
        </div>
        {embedded && title ? null : (
          <p
            aria-hidden={plain}
            className="animate-fade max-w-sm px-4 text-center text-base text-balance"
          >
            {plain ? (title ?? "Загрузка…") : (beatLine ?? line)}
          </p>
        )}
      </div>
    </div>
  );
}

export function ScreenError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="animate-rise flex flex-col items-center gap-3 py-10">
      <p className="text-center text-lg font-medium">{message}</p>
      {onRetry ? (
        <Button className="h-12 min-w-40 text-base" onClick={onRetry}>
          Повторить
        </Button>
      ) : null}
    </div>
  );
}
