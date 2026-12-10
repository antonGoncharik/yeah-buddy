"use client";

import { useState } from "react";
import {
  buildConsistencyGrid,
  type ConsistencyCell,
  type ConsistencyKind,
  type ReviewBrief,
} from "@/entities/ai";
import { formatIsoDate } from "@/entities/day";
import { formatMacro } from "@/entities/nutrition";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";

const DAY_LABELS = [
  { id: "mon", label: "Пн" },
  { id: "tue", label: "" },
  { id: "wed", label: "Ср" },
  { id: "thu", label: "" },
  { id: "fri", label: "Пт" },
  { id: "sat", label: "" },
  { id: "sun", label: "Вс" },
] as const;

const CELL_STYLES: Record<ConsistencyKind, string> = {
  out: "bg-transparent pointer-events-none",
  empty: "bg-muted/70",
  food: "bg-foreground/18",
  protein: "bg-[var(--macro-protein)]",
  gym: "bg-primary",
  both: "bg-primary",
};

export function ReviewConsistencyCard({
  brief,
  showGym = true,
}: {
  brief: ReviewBrief;
  showGym?: boolean;
}) {
  const grid = buildConsistencyGrid(brief, showGym);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  if (grid.weeks.length === 0 || grid.totalDays === 0) {
    return null;
  }

  let selectedCell: ConsistencyCell | null = null;
  if (selectedDate != null) {
    for (const week of grid.weeks) {
      const found = week.find(
        (cell) => cell.date === selectedDate && cell.kind !== "out",
      );
      if (found) {
        selectedCell = found;
        break;
      }
    }
  }

  const compact = grid.weeks.length > 6;

  return (
    <section className="card-surface animate-rise flex flex-col gap-3 px-4 py-4">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-foreground">Ритм</p>
        <p className="font-num text-xs font-medium text-muted-foreground">
          {grid.activeDays} из {grid.totalDays} дн.
        </p>
      </div>

      <div className="flex items-stretch gap-1.5">
        <div
          aria-hidden
          className={cn(
            "grid grid-rows-7 text-[10px] leading-none text-muted-foreground",
            compact ? "gap-1" : "gap-1.5",
          )}
        >
          {DAY_LABELS.map((day) => (
            <span key={day.id} className="flex items-center justify-end pr-0.5">
              {day.label}
            </span>
          ))}
        </div>

        <div
          className={cn("grid w-fit max-w-full", compact ? "gap-1" : "gap-1.5")}
          style={{
            gridTemplateColumns: `repeat(${grid.weeks.length}, minmax(0, ${compact ? "0.9rem" : "1.35rem"}))`,
          }}
        >
          {grid.weeks.map((week) => (
            <div
              key={week[0]?.date ?? "week"}
              className={cn("grid grid-rows-7", compact ? "gap-1" : "gap-1.5")}
            >
              {week.map((cell) => {
                const selected = selectedCell?.date === cell.date;
                if (cell.kind === "out") {
                  return (
                    <span
                      key={cell.date}
                      aria-hidden
                      className={cn(
                        "aspect-square w-full",
                        compact ? "rounded-[3px]" : "rounded-md",
                      )}
                    />
                  );
                }
                return (
                  <button
                    key={cell.date}
                    type="button"
                    aria-label={cellAriaLabel(cell)}
                    aria-pressed={selected}
                    onClick={() => {
                      haptic("tick");
                      setSelectedDate((current) =>
                        current === cell.date ? null : cell.date,
                      );
                    }}
                    className={cn(
                      "relative aspect-square w-full transition-transform duration-150 active:scale-90",
                      compact ? "rounded-[3px]" : "rounded-md",
                      CELL_STYLES[cell.kind],
                      selected &&
                        "ring-2 ring-foreground ring-offset-1 ring-offset-card",
                    )}
                  >
                    {cell.kind === "both" ? (
                      <span
                        aria-hidden
                        className="absolute inset-[22%] rounded-full bg-[var(--macro-protein)]"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {selectedCell ? (
        <p className="font-num text-xs leading-snug text-foreground">
          {cellDetailLine(selectedCell)}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-muted-foreground">
        <LegendItem
          swatch="bg-[var(--macro-protein)]"
          label={`Белок (${grid.proteinDays})`}
        />
        {showGym ? (
          <>
            <LegendItem swatch="bg-primary" label={`Зал (${grid.gymDays})`} />
            <LegendItem
              swatch="bg-primary"
              dot
              label={`Оба (${grid.bothDays})`}
            />
          </>
        ) : null}
        <LegendItem swatch="bg-foreground/18" label="Еда" />
      </div>
    </section>
  );
}

function LegendItem({
  swatch,
  label,
  dot = false,
}: {
  swatch: string;
  label: string;
  dot?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        aria-hidden
        className={cn("relative size-2.5 shrink-0 rounded-[3px]", swatch)}
      >
        {dot ? (
          <span className="absolute inset-[2px] rounded-full bg-[var(--macro-protein)]" />
        ) : null}
      </span>
      <span>{label}</span>
    </span>
  );
}

function cellDetailLine(cell: ConsistencyCell): string {
  const parts: string[] = [formatIsoDate(cell.date, "d MMM")];
  if (cell.protein != null) {
    parts.push(
      cell.proteinTarget != null
        ? `белок ${formatMacro(cell.protein)} / ${formatMacro(cell.proteinTarget)} г`
        : `белок ${formatMacro(cell.protein)} г`,
    );
  }
  if (cell.gym) {
    parts.push("зал ✓");
  }
  if (parts.length === 1) {
    parts.push("без записей");
  }
  return parts.join(" · ");
}

function cellAriaLabel(cell: ConsistencyCell): string {
  return cellDetailLine(cell);
}
