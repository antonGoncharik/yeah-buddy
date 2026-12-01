"use client";

import { previewRation, RATIONS, type RationId } from "@/entities/food";
import { formatKcal, formatMacro, type Macros } from "@/entities/nutrition";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";

export function RationCards({
  selected,
  goals,
  disabled,
  compact = false,
  onPick,
}: {
  selected: RationId | null;
  goals: { rest: Macros; training: Macros } | null;
  disabled?: boolean;
  compact?: boolean;
  onPick: (id: RationId) => void;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      {RATIONS.map((preset) => {
        const pressed = selected === preset.id;
        const preview = goals ? previewRation(preset.id, goals) : null;
        return (
          <button
            key={preset.id}
            type="button"
            aria-pressed={pressed}
            disabled={disabled}
            className={cn(
              "w-full rounded-[22px] text-left transition-[transform,box-shadow,background-color,color] duration-300 ease-[var(--ease-out-soft)] active:scale-[0.98] motion-reduce:transition-none disabled:opacity-50",
              compact ? "px-4 py-3" : "px-4 py-4",
              pressed
                ? "bg-primary text-primary-foreground shadow-sm"
                : "card-surface hover:bg-muted/30",
            )}
            onClick={() => {
              if (!pressed) {
                haptic("tick");
              } else {
                haptic("tap");
              }
              onPick(preset.id);
            }}
          >
            <p
              className={cn(
                "font-semibold tracking-tight",
                compact ? "text-base" : "text-lg",
              )}
            >
              {preset.name}
            </p>
            {compact ? (
              preview ? (
                <p
                  className={cn(
                    "font-num mt-1 text-xs",
                    pressed
                      ? "text-primary-foreground/80"
                      : "text-muted-foreground",
                  )}
                >
                  Отдых {formatKcal(preview.rest.totals.kcal)} · зал{" "}
                  {formatKcal(preview.training.totals.kcal)}
                </p>
              ) : (
                <p
                  className={cn(
                    "mt-1 line-clamp-2 text-xs",
                    pressed
                      ? "text-primary-foreground/80"
                      : "text-muted-foreground",
                  )}
                >
                  {preset.hint}
                </p>
              )
            ) : (
              <>
                <p
                  className={cn(
                    "mt-1 text-sm leading-snug",
                    pressed
                      ? "text-primary-foreground/80"
                      : "text-muted-foreground",
                  )}
                >
                  {preset.hint}
                </p>
                {preview ? (
                  <div
                    className={cn(
                      "mt-2.5 flex flex-col gap-1 rounded-2xl px-3 py-2 text-xs",
                      pressed
                        ? "bg-primary-foreground/12 text-primary-foreground/90"
                        : "surface-inset text-muted-foreground",
                    )}
                  >
                    <MacroLine
                      label="Отдых"
                      totals={preview.rest.totals}
                      pressed={pressed}
                    />
                    <MacroLine
                      label="Тренировка"
                      totals={preview.training.totals}
                      pressed={pressed}
                    />
                  </div>
                ) : null}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}

function MacroLine({
  label,
  totals,
  pressed,
}: {
  label: string;
  totals: Macros;
  pressed: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span className={pressed ? "font-medium" : "font-medium text-foreground"}>
        {label}
      </span>
      <span className="font-num">
        Б {formatMacro(totals.protein)} · Ж {formatMacro(totals.fat)} · У{" "}
        {formatMacro(totals.carbs)} · {formatKcal(totals.kcal)} ккал
      </span>
    </div>
  );
}
