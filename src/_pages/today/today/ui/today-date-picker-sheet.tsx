"use client";

import { ChevronLeft, ChevronRight, Dumbbell } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  canShiftYearMonthForward,
  clampYearMonth,
  formatIsoDate,
  formatYearMonth,
  latestWritableDayDate,
  monthGrid,
  nextIsoDate,
  readCachedDay,
  shiftYearMonth,
  WEEKDAY_LABELS,
  yearMonthFromIso,
} from "@/entities/day";
import {
  type ProjectedScheduleDay,
  readScheduleDays,
} from "@/entities/workout";
import { cachedGet } from "@/shared/api";
import { cn, useHorizontalSwipe } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button, buttonVariants } from "@/shared/ui/button";
import { SheetFrame } from "@/shared/ui/sheet-frame";

export function TodayDatePickerSheet({
  date,
  today,
  gymEnabled = false,
  onSelect,
  onCancel,
}: {
  date: string;
  today: string;
  gymEnabled?: boolean;
  onSelect: (next: string) => void;
  onCancel: () => void;
}) {
  const maxSelectableDate = latestWritableDayDate(today);
  const [month, setMonth] = useState(() =>
    clampYearMonth(yearMonthFromIso(date), today, maxSelectableDate),
  );
  const canNext = canShiftYearMonthForward(month, today, maxSelectableDate);
  const cells = monthGrid(month, today, maxSelectableDate);
  const [scheduleByDate, setScheduleByDate] = useState<
    Record<string, ProjectedScheduleDay>
  >({});

  const firstCell = cells[0]?.date;
  const lastCell = cells.at(-1)?.date;
  const scheduleRequestRef = useRef(0);

  useEffect(() => {
    if (!gymEnabled || !firstCell || !lastCell) {
      return;
    }
    const requestId = ++scheduleRequestRef.current;
    const url = `/api/workout-schedule?start=${encodeURIComponent(firstCell)}&end=${encodeURIComponent(lastCell)}`;
    void cachedGet(url, (payload) => {
      if (requestId !== scheduleRequestRef.current) {
        return true;
      }
      const days = readScheduleDays(payload);
      const map: Record<string, ProjectedScheduleDay> = {};
      for (const item of days) {
        map[item.date] = item;
      }
      setScheduleByDate(map);
      return true;
    }).catch(() => null);
  }, [firstCell, gymEnabled, lastCell]);

  function goMonth(delta: number) {
    const next = shiftYearMonth(month, delta);
    if (delta > 0 && next > yearMonthFromIso(maxSelectableDate)) {
      return;
    }
    haptic("tick");
    setMonth(next);
  }

  function pick(next: string) {
    if (next > maxSelectableDate) {
      return;
    }
    haptic("tap");
    onSelect(next);
  }

  const tomorrow = nextIsoDate(today);
  const calendarSwipe = useHorizontalSwipe({
    onSwipeLeft: () => {
      if (canNext) {
        goMonth(1);
      }
    },
    onSwipeRight: () => goMonth(-1),
  });

  return (
    <SheetFrame label="Календарь" onCancel={onCancel}>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="flex size-10 items-center justify-center rounded-xl text-foreground transition-[background-color,transform] duration-200 ease-[var(--ease-out-soft)] hover:bg-muted active:scale-95"
          aria-label="Предыдущий месяц"
          onClick={() => goMonth(-1)}
        >
          <ChevronLeft className="size-5" />
        </button>
        <p className="min-w-0 flex-1 truncate text-center text-base font-semibold capitalize">
          {formatYearMonth(month)}
        </p>
        <button
          type="button"
          className="flex size-10 items-center justify-center rounded-xl text-foreground transition-[background-color,transform] duration-200 ease-[var(--ease-out-soft)] hover:bg-muted active:scale-95 disabled:opacity-30"
          aria-label="Следующий месяц"
          disabled={!canNext}
          onClick={() => {
            if (!canNext) {
              return;
            }
            goMonth(1);
          }}
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-y-0.5" {...calendarSwipe}>
        {WEEKDAY_LABELS.map((label) => (
          <span
            key={label}
            className="py-0.5 text-center text-xs font-medium text-muted-foreground"
          >
            {label}
          </span>
        ))}
        {cells.map((cell) => {
          const selected = cell.date === date;
          const isToday = cell.date === today;
          const isFuture = cell.date > today;
          const cached = cell.disabled ? null : readCachedDay(cell.date);
          const hasFood = Boolean(
            cached?.meals.some((meal) => meal.items.length > 0),
          );
          const gymPlan = scheduleByDate[cell.date];
          const hasGym = gymPlan?.isTraining === true;

          return (
            <button
              key={cell.date}
              type="button"
              disabled={cell.disabled}
              aria-current={selected ? "date" : undefined}
              aria-label={formatIsoDate(cell.date, "d MMMM")}
              className={cn(
                "font-num relative flex h-10 w-full flex-col items-center justify-center rounded-xl text-sm font-medium transition-[background-color,transform,color] duration-200 ease-[var(--ease-out-soft)] active:scale-95 disabled:pointer-events-none disabled:opacity-25",
                cell.inMonth ? "text-foreground" : "text-muted-foreground",
                isFuture && !selected ? "text-foreground/80" : null,
                selected
                  ? "bg-primary font-bold text-primary-foreground shadow-2xs"
                  : "hover:bg-muted/75",
                isToday && !selected ? "ring-1.5 ring-primary/45" : null,
              )}
              onClick={() => pick(cell.date)}
            >
              <span>{Number(cell.date.slice(8))}</span>
              <span className="mt-0.5 flex h-2 items-center gap-1" aria-hidden>
                {hasFood ? (
                  <span
                    className={cn(
                      "size-1 rounded-full",
                      selected ? "bg-primary-foreground/90" : "bg-primary",
                    )}
                  />
                ) : null}
                {hasGym ? (
                  <Dumbbell
                    className={cn(
                      "size-2.5",
                      selected
                        ? "text-primary-foreground/90"
                        : "text-primary/80",
                    )}
                  />
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <p className="px-1 text-center text-xs text-muted-foreground">
        Доступно планирование рациона до 7 дней вперёд
      </p>

      <div className="grid grid-cols-3 gap-1.5">
        {date !== today ? (
          <Button
            type="button"
            variant="outline"
            className="h-10 px-2 text-xs font-medium"
            onClick={() => pick(today)}
          >
            Сегодня
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="h-10 px-2 text-xs font-medium"
            onClick={() => pick(tomorrow)}
          >
            На завтра
          </Button>
        )}
        <Link
          href="/today/week"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "h-10 px-2 text-xs font-medium",
          )}
        >
          Неделя
        </Link>
        <Link
          href="/today/history"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "h-10 px-2 text-xs font-medium",
          )}
        >
          История еды
        </Link>
      </div>
    </SheetFrame>
  );
}
