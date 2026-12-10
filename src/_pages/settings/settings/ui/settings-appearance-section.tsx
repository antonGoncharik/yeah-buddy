"use client";

import { Check, Moon, Sparkles, Square, Sun, SunMedium } from "lucide-react";
import { DARK_THEME_LABEL } from "@/entities/nutrition";
import {
  type BackdropStyle,
  cn,
  type Palette,
  type Theme,
} from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Segmented } from "@/shared/ui/segmented";
import { useTheme } from "@/shared/ui/theme-provider";

const PALETTE_OPTIONS: Array<{
  id: Palette;
  label: string;
  hint: string;
  swatches: { light: [string, string, string]; dark: [string, string, string] };
}> = [
  {
    id: "warm",
    label: "Тёплая",
    hint: "Персик",
    swatches: {
      light: ["#f6f4ee", "#fcfbf8", "#c46238"],
      dark: ["#2c241f", "#3a312b", "#e8a06a"],
    },
  },
  {
    id: "graphite",
    label: "Графит",
    hint: "Индиго",
    swatches: {
      light: ["#f4f5f8", "#fcfcfd", "#3d4ad4"],
      dark: ["#1c1e26", "#2a2d38", "#8ea2f2"],
    },
  },
  {
    id: "forest",
    label: "Хвоя",
    hint: "Изумруд",
    swatches: {
      light: ["#eef4ef", "#fbfdfb", "#1d8a55"],
      dark: ["#14241c", "#24362c", "#5dce96"],
    },
  },
  {
    id: "cobalt",
    label: "Кобальт",
    hint: "Синий",
    swatches: {
      light: ["#f3f6fc", "#fcfdff", "#2f62d8"],
      dark: ["#141c2e", "#243044", "#7aa8ff"],
    },
  },
];

export function SettingsAppearanceSection({
  theme,
  setTheme,
}: {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}) {
  const { palette, setPalette, backdrop, setBackdrop } = useTheme();
  const modeKey = theme === "dark" ? "dark" : "light";

  return (
    <section className="card-surface animate-rise flex flex-col gap-4 px-5 py-4">
      <div className="flex flex-col gap-2.5">
        <h2 className="text-xl font-semibold">Оформление</h2>
        <Segmented
          value={theme}
          options={[
            {
              id: "light",
              label: "Светлая",
              icon: <Sun className="size-4" aria-hidden />,
            },
            {
              id: "dark",
              label: DARK_THEME_LABEL,
              icon: <Moon className="size-4" aria-hidden />,
            },
          ]}
          onChange={setTheme}
        />
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-[0.04em] text-muted-foreground uppercase">
          Палитра
        </p>
        <div className="grid grid-cols-2 gap-2">
          {PALETTE_OPTIONS.map((option) => {
            const active = palette === option.id;
            const [bg, card, accent] = option.swatches[modeKey];
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (active) {
                    return;
                  }
                  haptic("tick");
                  setPalette(option.id);
                }}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-[transform,border-color,background-color] duration-200 ease-[var(--ease-out-soft)] active:scale-[0.98]",
                  active
                    ? "border-primary/40 bg-primary/[0.08]"
                    : "border-border/40 bg-muted/30",
                )}
              >
                <span
                  aria-hidden
                  className="relative flex size-9 shrink-0 items-center justify-center rounded-xl border border-black/10 shadow-2xs dark:border-white/10"
                  style={{ backgroundColor: bg }}
                >
                  <span
                    className="size-5 rounded-lg border border-black/8 shadow-2xs"
                    style={{ backgroundColor: card }}
                  />
                  <span
                    className="absolute right-1 bottom-1 size-2.5 rounded-full ring-1 ring-white/80 dark:ring-black/50"
                    style={{ backgroundColor: accent }}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold leading-tight">
                    {option.label}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                    {option.hint}
                  </span>
                </span>
                {active ? (
                  <Check className="size-4 shrink-0 text-primary" aria-hidden />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-[0.04em] text-muted-foreground uppercase">
          Фон
        </p>
        <Segmented<BackdropStyle>
          value={backdrop}
          options={[
            {
              id: "doodles",
              label: "Узор",
              icon: <Sparkles className="size-3.5" aria-hidden />,
            },
            {
              id: "glow",
              label: "Свечение",
              icon: <SunMedium className="size-3.5" aria-hidden />,
            },
            {
              id: "clean",
              label: "Чистый",
              icon: <Square className="size-3.5" aria-hidden />,
            },
          ]}
          onChange={setBackdrop}
        />
      </div>
    </section>
  );
}
