"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { cn, refreshSystemChromeColors } from "@/shared/lib/core";
import {
  BarbellMark,
  CookieMark,
  DumbbellMark,
  MugMark,
} from "@/shared/ui/doodles";
import { useTheme } from "@/shared/ui/theme-provider";

export type DayMood = "rest" | "training" | "deload";

const DayMoodContext = createContext<{
  mood: DayMood | null;
  setMood: (mood: DayMood | null) => void;
} | null>(null);

export function DayMoodProvider({ children }: { children: React.ReactNode }) {
  const [mood, setMoodState] = useState<DayMood | null>(null);

  const setMood = useCallback((next: DayMood | null) => {
    setMoodState(next);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (mood) {
      root.dataset.day = mood;
    } else {
      delete root.dataset.day;
    }
    refreshSystemChromeColors();
  }, [mood]);

  const value = useMemo(() => ({ mood, setMood }), [mood, setMood]);

  return (
    <DayMoodContext.Provider value={value}>{children}</DayMoodContext.Provider>
  );
}

export function useDayMood() {
  const context = useContext(DayMoodContext);
  if (!context) {
    throw new Error("useDayMood must be used within DayMoodProvider");
  }
  return context;
}

export function DayBackdrop() {
  const { mood } = useDayMood();
  const { backdrop } = useTheme();

  if (backdrop === "clean") {
    return null;
  }

  const showDoodles = backdrop === "doodles";

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-x-0 top-0 z-[1] h-[calc(var(--app-safe-top)+6.75rem)] bg-[linear-gradient(to_bottom,var(--background)_calc(var(--app-safe-top)+3rem),transparent)]" />
      <div className="absolute inset-0">
        <PaletteGlowBackdrop />
      </div>
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-700 ease-[var(--ease-out-soft)] motion-reduce:transition-none",
          mood === "rest" ? "opacity-100" : "opacity-0",
        )}
      >
        <RestBackdrop showDoodles={showDoodles} />
      </div>
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-700 ease-[var(--ease-out-soft)] motion-reduce:transition-none",
          mood === "training" ? "opacity-100" : "opacity-0",
        )}
      >
        <TrainingBackdrop showDoodles={showDoodles} />
      </div>
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-700 ease-[var(--ease-out-soft)] motion-reduce:transition-none",
          mood === "deload" ? "opacity-100" : "opacity-0",
        )}
      >
        <TrainingBackdrop deload showDoodles={showDoodles} />
      </div>
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.024] mix-blend-overlay dark:opacity-[0.034]"
      >
        <filter id="yb-film-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.8"
            numOctaves={3}
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#yb-film-grain)" />
      </svg>
    </div>
  );
}

function PaletteGlowBackdrop() {
  return (
    <>
      <div
        className="absolute inset-0 transition-opacity duration-[var(--theme-duration)] ease-[var(--ease-out-soft)] motion-reduce:transition-none"
        style={{
          background:
            "radial-gradient(115% 75% at 50% -18%, color-mix(in oklch, var(--primary) 18%, transparent), transparent 65%)",
        }}
      />
      <div
        className="absolute inset-0 transition-opacity duration-[var(--theme-duration)] ease-[var(--ease-out-soft)] motion-reduce:transition-none"
        style={{
          background:
            "radial-gradient(65% 42% at 92% 106%, color-mix(in oklch, var(--primary) 11%, transparent), transparent 62%)",
        }}
      />
    </>
  );
}

function RestBackdrop({ showDoodles = true }: { showDoodles?: boolean }) {
  return (
    <>
      {showDoodles ? (
        <svg
          aria-hidden
          className="absolute inset-0 h-full w-full animate-wallpaper-drift"
        >
          <defs>
            <pattern
              id="rest-wallpaper"
              width="360"
              height="460"
              patternUnits="userSpaceOnUse"
            >
              <Mark x={52} y={148} rotate={-8} scale={1.62}>
                <CookieMark ink="var(--wallpaper-ink)" />
              </Mark>
              <Mark x={228} y={132} rotate={6} scale={1.58}>
                <MugMark ink="var(--wallpaper-ink)" />
              </Mark>
              <Mark x={86} y={292} rotate={-6} scale={1.52}>
                <MugMark ink="var(--wallpaper-ink)" />
              </Mark>
              <Mark x={268} y={324} rotate={8} scale={1.45}>
                <CookieMark ink="var(--wallpaper-ink)" />
              </Mark>
              <Mark x={176} y={412} rotate={-10} scale={1.4}>
                <CookieMark ink="var(--wallpaper-ink)" />
              </Mark>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#rest-wallpaper)" />
        </svg>
      ) : null}
    </>
  );
}

function TrainingBackdrop({
  deload = false,
  showDoodles = true,
}: {
  deload?: boolean;
  showDoodles?: boolean;
}) {
  const plates: 1 | 3 = deload ? 1 : 3;
  const patternId = deload ? "deload-wallpaper" : "train-wallpaper-v4";

  return (
    <>
      {showDoodles ? (
        <svg
          aria-hidden
          className="absolute inset-0 h-full w-full animate-wallpaper-drift"
        >
          <defs>
            <pattern
              id={patternId}
              width="360"
              height="460"
              patternUnits="userSpaceOnUse"
            >
              <Mark x={56} y={146} rotate={-8} scale={1.62}>
                <DumbbellMark ink="var(--wallpaper-ink)" />
              </Mark>
              <Mark x={232} y={132} rotate={5} scale={1.48}>
                <BarbellMark ink="var(--wallpaper-ink)" plates={plates} />
              </Mark>
              <Mark x={78} y={304} rotate={-4} scale={1.42}>
                <BarbellMark ink="var(--wallpaper-ink)" plates={plates} />
              </Mark>
              <Mark x={254} y={332} rotate={-9} scale={1.58}>
                <DumbbellMark ink="var(--wallpaper-ink)" />
              </Mark>
              <Mark x={168} y={416} rotate={-6} scale={1.4}>
                <BarbellMark ink="var(--wallpaper-ink)" plates={plates} />
              </Mark>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </svg>
      ) : null}
    </>
  );
}

function Mark({
  x,
  y,
  rotate,
  scale = 1,
  children,
}: {
  x: number;
  y: number;
  rotate: number;
  scale?: number;
  children: ReactNode;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      {children}
    </g>
  );
}
