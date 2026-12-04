"use client";

import { useState } from "react";
import { calendarToday } from "@/entities/day";
import type {
  MuscleId,
  SessionSwapOption,
  SwapEquipmentKind,
} from "@/entities/workout";
import {
  activeSoreMarks,
  readStoredSoreMarks,
  SWAP_EQUIPMENT_LABELS,
  soreMuscles,
} from "@/entities/workout";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { SheetFrame } from "@/shared/ui/sheet-frame";

const EQUIPMENT_ORDER: SwapEquipmentKind[] = [
  "dumbbell",
  "machine",
  "barbell",
  "bodyweight",
];

export function SessionSwapSheetContent({
  muscle,
  muscleId,
  options,
  loading,
  error,
  pendingId,
  onCancel,
  onPick,
}: {
  muscle: string | null;
  muscleId: MuscleId | null;
  options: SessionSwapOption[];
  loading: boolean;
  error: string | null;
  pendingId: string | null;
  onCancel: () => void;
  onPick: (exerciseId: string, name: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | SwapEquipmentKind>("all");
  const sore = soreMuscles(
    activeSoreMarks(readStoredSoreMarks(), calendarToday()),
  );
  const muscleSore = muscleId != null && sore.includes(muscleId);

  const presentEquipments = EQUIPMENT_ORDER.filter((eq) =>
    options.some((opt) => opt.equipment === eq),
  );
  const visible =
    filter === "all"
      ? options
      : options.filter((opt) => opt.equipment === filter);

  return (
    <SheetFrame
      title={muscle ? `Тренажёр занят · ${muscle}` : "Заменить на сегодня"}
      onCancel={onCancel}
    >
      <p className="text-xs leading-snug text-muted-foreground">
        Подмена сработает только в сегодняшней тренировке — основной шаблон
        программы останется прежним.
      </p>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {loading ? (
        <p className="py-3 text-sm text-muted-foreground">
          Подбираю упражнения на ту же мышцу…
        </p>
      ) : null}
      {muscleSore ? (
        <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-xs leading-snug text-amber-800 dark:text-amber-300">
          Эта мышца отмечена как уставшая — замена останется в той же зоне.
        </p>
      ) : null}

      {!loading && presentEquipments.length > 1 ? (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              haptic("tick");
              setFilter("all");
            }}
            className={cn(
              "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
              filter === "all"
                ? "border-primary/40 bg-primary/12 text-primary"
                : "border-border/60 bg-card/70 text-muted-foreground",
            )}
          >
            Все
          </button>
          {presentEquipments.map((eq) => (
            <button
              key={eq}
              type="button"
              onClick={() => {
                haptic("tick");
                setFilter(eq);
              }}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                filter === eq
                  ? "border-primary/40 bg-primary/12 text-primary"
                  : "border-border/60 bg-card/70 text-muted-foreground",
              )}
            >
              {SWAP_EQUIPMENT_LABELS[eq]}
            </button>
          ))}
        </div>
      ) : null}

      {!loading && !error && visible.length === 0 ? (
        <p className="py-2 text-sm text-muted-foreground">
          На эту мышцу подходящих альтернатив не нашлось.
        </p>
      ) : null}

      {visible.length > 0 ? (
        <div className="flex min-h-0 shrink flex-col gap-1.5 overflow-y-auto overscroll-contain pr-0.5">
          {visible.map((option) => {
            const isPending = pendingId === option.exerciseId;
            return (
              <button
                key={option.exerciseId}
                type="button"
                disabled={pendingId != null}
                onClick={() => {
                  haptic("tap");
                  onPick(option.exerciseId, option.name);
                }}
                className={cn(
                  "surface-inset flex min-h-12 w-full shrink-0 items-center justify-between gap-3 px-3 py-2 text-left transition-all duration-150 hover:bg-muted/80 active:scale-[0.99] disabled:opacity-50",
                  isPending && "ring-1.5 ring-primary/50",
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-base font-semibold text-foreground">
                    {option.name}
                  </span>
                  {option.line ? (
                    <span className="font-num text-xs text-muted-foreground">
                      {option.line}
                    </span>
                  ) : null}
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <span className="rounded-full bg-card/90 px-2 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-inset ring-border/50">
                    {SWAP_EQUIPMENT_LABELS[option.equipment]}
                  </span>
                  {!option.fromCatalog ? (
                    <span className="text-[10px] font-medium text-primary">
                      в твоих
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </SheetFrame>
  );
}
