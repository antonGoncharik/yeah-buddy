"use client";

import Link from "next/link";
import {
  dayHasFood,
  formatIsoDate,
  type WeekSlot,
  weekSlotHref,
} from "@/entities/day";
import { proteinInGoal } from "@/entities/nutrition";
import { cn } from "@/shared/lib/core";

export function WeekRhythmStrip({
  items,
  today,
  fromSettings,
}: {
  items: WeekSlot[];
  today: string;
  fromSettings: boolean;
}) {
  if (items.length === 0) {
    return null;
  }

  const ordered = [...items].reverse();
  const loggedDays = ordered.filter((slot) => dayHasFood(slot.day)).length;
  const gymDays = ordered.filter(
    (slot) => slot.session?.status === "completed",
  ).length;

  return (
    <section
      aria-label="Ритм за 7 дней"
      className="card-surface animate-rise flex flex-col gap-3.5 px-4 py-4"
    >
      <div className="flex items-baseline justify-between gap-3 px-0.5">
        <span className="text-[11px] font-semibold tracking-[0.05em] text-muted-foreground uppercase">
          Ритм 7 дней
        </span>
        <span className="font-num text-xs font-medium text-muted-foreground">
          еда {loggedDays}/7
          {gymDays > 0 ? ` · зал ${gymDays}` : ""}
        </span>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {ordered.map((slot) => {
          const href = weekSlotHref(slot, today, fromSettings);
          const isToday = slot.date === today;
          const hasFood = dayHasFood(slot.day);
          const targetProtein = slot.day?.target_protein ?? 0;
          const factProtein = slot.day?.fact_protein ?? 0;
          const ratio =
            hasFood && targetProtein > 0
              ? Math.min(Math.max(factProtein / targetProtein, 0.14), 1)
              : hasFood
                ? 0.6
                : 0;
          const proteinHit =
            hasFood && proteinInGoal(factProtein, targetProtein);
          const gymDone = slot.session?.status === "completed";
          const gymPlanned = slot.session?.status === "planned";

          const cell = (
            <>
              <span
                className="flex h-2 items-center justify-center"
                aria-hidden
              >
                {gymDone ? (
                  <span className="size-1.5 rounded-full bg-primary" />
                ) : gymPlanned ? (
                  <span className="size-1.5 rounded-full ring-1.5 ring-primary/60" />
                ) : null}
              </span>
              <span
                aria-hidden
                className={cn(
                  "flex h-15 w-full items-end overflow-hidden rounded-xl bg-muted/65 p-0.5 ring-1 ring-inset ring-foreground/[0.04]",
                  isToday && "ring-primary/35",
                )}
              >
                {ratio > 0 ? (
                  <span
                    className={cn(
                      "w-full rounded-[9px] transition-[height,background-color] duration-500 ease-[var(--ease-out-soft)]",
                      proteinHit
                        ? "bg-[var(--macro-protein)]"
                        : "bg-primary/45",
                    )}
                    style={{ height: `${Math.round(ratio * 100)}%` }}
                  />
                ) : null}
              </span>
              <span
                className={cn(
                  "mt-0.5 text-[10px] leading-none uppercase",
                  isToday
                    ? "font-bold text-primary"
                    : "font-medium text-muted-foreground",
                )}
              >
                {formatIsoDate(slot.date, "EEEEEE")}
              </span>
              <span
                className={cn(
                  "font-num text-[11px] leading-none",
                  isToday
                    ? "font-bold text-foreground"
                    : "font-medium text-muted-foreground/80",
                )}
              >
                {Number(slot.date.slice(8))}
              </span>
            </>
          );

          if (href) {
            return (
              <Link
                key={slot.date}
                href={href}
                aria-label={formatIsoDate(slot.date, "EEEE, d MMMM")}
                className="flex min-w-0 flex-col items-center gap-1 rounded-xl py-0.5 transition-transform duration-150 active:scale-95"
              >
                {cell}
              </Link>
            );
          }

          return (
            <div
              key={slot.date}
              className="flex min-w-0 flex-col items-center gap-1 py-0.5"
            >
              {cell}
            </div>
          );
        })}
      </div>
    </section>
  );
}
