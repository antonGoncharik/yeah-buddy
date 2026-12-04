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
  const { backdrop, palette } = useTheme();

  if (backdrop === "clean") {
    return null;
  }

  const showDoodles = backdrop === "doodles";
  const customPalette = palette !== "warm";

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-x-0 top-0 z-[1] h-[calc(var(--app-safe-top)+6.75rem)] bg-[linear-gradient(to_bottom,var(--background)_calc(var(--app-safe-top)+3rem),transparent)]" />
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-700 ease-[var(--ease-out-soft)] motion-reduce:transition-none",
          mood == null || customPalette ? "opacity-100" : "opacity-0",
        )}
      >
        <PaletteGlowBackdrop />
      </div>
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-700 ease-[var(--ease-out-soft)] motion-reduce:transition-none",
          mood === "rest" ? "opacity-100" : "opacity-0",
        )}
      >
        <RestBackdrop showGlow={!customPalette} showDoodles={showDoodles} />
      </div>
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-700 ease-[var(--ease-out-soft)] motion-reduce:transition-none",
          mood === "training" ? "opacity-100" : "opacity-0",
        )}
      >
        <TrainingBackdrop showGlow={!customPalette} showDoodles={showDoodles} />
      </div>
      <div
        className={cn(
          "absolute inset-0 transition-opacity duration-700 ease-[var(--ease-out-soft)] motion-reduce:transition-none",
          mood === "deload" ? "opacity-100" : "opacity-0",
        )}
      >
        <TrainingBackdrop
          deload
          showGlow={!customPalette}
          showDoodles={showDoodles}
        />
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

function RestBackdrop({
  showGlow = true,
  showDoodles = true,
}: {
  showGlow?: boolean;
  showDoodles?: boolean;
}) {
  return (
    <>
      {showGlow ? (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(120%_85%_at_50%_-18%,oklch(0.84_0.07_132_/_0.55),transparent_66%)] transition-opacity duration-[var(--theme-duration)] ease-[var(--ease-out-soft)] motion-reduce:transition-none dark:bg-[radial-gradient(120%_85%_at_50%_-18%,oklch(0.4_0.07_142_/_0.5),transparent_68%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(70%_45%_at_8%_108%,oklch(0.76_0.07_145_/_0.3),transparent_62%)] transition-opacity duration-[var(--theme-duration)] ease-[var(--ease-out-soft)] motion-reduce:transition-none dark:bg-[radial-gradient(70%_45%_at_8%_108%,oklch(0.34_0.06_145_/_0.38),transparent_62%)]" />
        </>
      ) : null}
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
  showGlow = true,
  showDoodles = true,
}: {
  deload?: boolean;
  showGlow?: boolean;
  showDoodles?: boolean;
}) {
  const plates: 1 | 3 = deload ? 1 : 3;
  const patternId = deload ? "deload-wallpaper" : "train-wallpaper-v4";

  return (
    <>
      {showGlow ? (
        <>
          <div
            className={
              deload
                ? "absolute inset-0 bg-[radial-gradient(120%_85%_at_50%_-18%,oklch(0.94_0.02_52_/_0.24),transparent_68%)] transition-opacity duration-[var(--theme-duration)] ease-[var(--ease-out-soft)] motion-reduce:transition-none dark:bg-[radial-gradient(120%_85%_at_50%_-18%,oklch(0.38_0.025_40_/_0.26),transparent_70%)]"
                : "absolute inset-0 bg-[radial-gradient(120%_85%_at_50%_-18%,oklch(0.84_0.08_52_/_0.55),transparent_66%)] transition-opacity duration-[var(--theme-duration)] ease-[var(--ease-out-soft)] motion-reduce:transition-none dark:bg-[radial-gradient(120%_85%_at_50%_-18%,oklch(0.48_0.12_42_/_0.55),transparent_68%)]"
            }
          />
          <div
            className={
              deload
                ? "absolute inset-0 bg-[radial-gradient(70%_45%_at_92%_108%,oklch(0.88_0.02_50_/_0.1),transparent_62%)] transition-opacity duration-[var(--theme-duration)] ease-[var(--ease-out-soft)] motion-reduce:transition-none dark:bg-[radial-gradient(70%_45%_at_92%_108%,oklch(0.32_0.02_40_/_0.2),transparent_62%)]"
                : "absolute inset-0 bg-[radial-gradient(70%_45%_at_92%_108%,oklch(0.76_0.09_42_/_0.28),transparent_62%)] transition-opacity duration-[var(--theme-duration)] ease-[var(--ease-out-soft)] motion-reduce:transition-none dark:bg-[radial-gradient(70%_45%_at_92%_108%,oklch(0.36_0.1_36_/_0.42),transparent_62%)]"
            }
          />
        </>
      ) : null}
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
