"use client";

import { ArrowUpRight, Trash2 } from "lucide-react";
import Link from "next/link";
import type { NamedMealHint } from "@/entities/nutrition";
import { shareMealLine } from "@/entities/nutrition";
import { cn } from "@/shared/lib/core";
import { Button } from "@/shared/ui/button";
import { SheetFrame } from "@/shared/ui/sheet-frame";

export function MealCopyDaySheet({
  yesterday,
  dayBefore,
  namedMeals,
  hasYesterday,
  hasDayBefore,
  hasItems,
  busy = false,
  onCopyDate,
  onApplyNamed,
  onSaveNamed,
  onShareMeal,
  onShareNamed,
  onDeleteNamed,
  onCancel,
}: {
  yesterday: string;
  dayBefore: string;
  namedMeals?: NamedMealHint[];
  hasYesterday?: boolean;
  hasDayBefore?: boolean;
  hasItems?: boolean;
  busy?: boolean;
  onCopyDate?: (date: string) => void;
  onApplyNamed?: (namedMealId: string) => void;
  onSaveNamed?: () => void;
  onShareMeal?: () => void;
  onShareNamed?: (namedMealId: string) => void;
  onDeleteNamed?: (namedMealId: string, name: string) => void;
  onCancel: () => void;
}) {
  const showRepeatRow = Boolean(onCopyDate && (hasYesterday || hasDayBefore));
  const bothRepeat = Boolean(hasYesterday && hasDayBefore);

  return (
    <SheetFrame title="Приём пищи" onCancel={onCancel}>
      {showRepeatRow && onCopyDate ? (
        <div
          className={cn(
            "grid shrink-0 gap-2",
            bothRepeat ? "grid-cols-2" : "grid-cols-1",
          )}
        >
          {hasYesterday ? (
            <Button
              type="button"
              className="h-10 w-full text-base"
              disabled={busy}
              onClick={() => onCopyDate(yesterday)}
            >
              Как вчера
            </Button>
          ) : null}
          {hasDayBefore ? (
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full text-base"
              disabled={busy}
              onClick={() => onCopyDate(dayBefore)}
            >
              Как позавчера
            </Button>
          ) : null}
        </div>
      ) : null}

      {namedMeals && namedMeals.length > 0 ? (
        <div className="flex min-h-0 shrink flex-col gap-1">
          <p className="shrink-0 px-1 text-xs font-medium text-muted-foreground">
            Сохранённые приёмы
          </p>
          <div className="surface-inset min-h-0 shrink divide-y divide-border/35 overflow-y-auto overscroll-contain px-2 py-0.5">
            {namedMeals.map((meal) => (
              <div key={meal.id} className="flex items-center gap-1 py-0.5">
                <button
                  type="button"
                  disabled={busy}
                  className="flex min-h-9 min-w-0 flex-1 items-center rounded-xl px-2.5 text-left text-sm font-medium transition-colors hover:bg-card/70 disabled:opacity-50"
                  onClick={() => onApplyNamed?.(meal.id)}
                >
                  <span className="block min-w-0 truncate">{meal.name}</span>
                </button>
                {onShareNamed ? (
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`Поделиться ${meal.name}`}
                    className="flex size-8 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-card/70 hover:text-foreground disabled:opacity-50"
                    onClick={() => onShareNamed(meal.id)}
                  >
                    <ArrowUpRight className="size-4" aria-hidden />
                  </button>
                ) : null}
                {onDeleteNamed ? (
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`Удалить ${meal.name}`}
                    className="flex size-8 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                    onClick={() => onDeleteNamed(meal.id, meal.name)}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {hasItems && (onSaveNamed || onShareMeal) ? (
        <div
          className={cn(
            "grid shrink-0 gap-2",
            onSaveNamed && onShareMeal ? "grid-cols-2" : "grid-cols-1",
          )}
        >
          {onSaveNamed ? (
            <Button
              type="button"
              variant="secondary"
              className="h-10 w-full text-sm"
              disabled={busy}
              onClick={onSaveNamed}
            >
              Сохранить приём
            </Button>
          ) : null}
          {onShareMeal ? (
            <Button
              type="button"
              variant="secondary"
              className="h-10 w-full text-sm"
              disabled={busy}
              onClick={onShareMeal}
            >
              {shareMealLine()}
            </Button>
          ) : null}
        </div>
      ) : null}

      <Link
        href="/settings/meals"
        className="flex h-11 w-full shrink-0 items-center justify-center rounded-xl text-base font-medium text-foreground transition-colors hover:bg-muted/60"
      >
        Настроить шаблон
      </Link>
      <Button
        type="button"
        variant="ghost"
        className="h-10 w-full shrink-0 text-base"
        onClick={onCancel}
      >
        Отмена
      </Button>
    </SheetFrame>
  );
}
