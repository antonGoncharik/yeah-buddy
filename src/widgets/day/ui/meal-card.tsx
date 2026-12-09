"use client";

import { ChevronDown, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { useDiaryDensity } from "@/entities/day";
import type {
  CopyDayHint,
  MealType,
  NamedMealHint,
} from "@/entities/nutrition";
import {
  formatKcal,
  formatMacro,
  getMealLabel,
  mealEmptyLine,
  repeatYesterdayMealLabel,
  sumMealItems,
  yesterdayMealSource,
} from "@/entities/nutrition";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button, buttonVariants } from "@/shared/ui/button";
import { SortableList } from "@/shared/ui/sortable-list";
import { mealActionButtonClass } from "./meal-action-bar";
import { MealCopyActions } from "./meal-copy-actions";
import { MealItemRow, type MealLine } from "./meal-item-row";
import { MealLogActions } from "./meal-log-actions";
import { MealTypeMark } from "./meal-type-mark";

export function MealCard({
  mealType,
  items,
  itemHref,
  addHref,
  barcodeHref,
  mealId,
  plateHref,
  dictateHref,
  aiText = false,
  logDate,
  logBusy = false,
  onDeleteItem,
  onEditItemGrams,
  onStepPiece,
  onReorderItems,
  date,
  copyDays,
  namedMeals,
  onCopyDate,
  onApplyNamed,
  onSaveNamed,
  onShareMeal,
  onShareNamed,
  onDeleteNamed,
  onFillTemplate,
  copyBusy = false,
  readOnly = false,
  wrapItemNames = false,
  proteinShare = null,
  defaultFoldedEmpty = false,
  className,
  style,
}: {
  mealType: MealType;
  items: MealLine[];
  itemHref?: (item: MealLine) => string;
  addHref?: string;
  barcodeHref?: string;
  mealId?: string;
  plateHref?: string;
  dictateHref?: string;
  aiText?: boolean;
  logDate?: string;
  logBusy?: boolean;
  onDeleteItem?: (item: MealLine) => void;
  onEditItemGrams?: (item: MealLine) => void;
  onStepPiece?: (item: MealLine, direction: -1 | 1) => void;
  onReorderItems?: (next: MealLine[]) => void;
  date?: string;
  copyDays?: CopyDayHint[];
  namedMeals?: NamedMealHint[];
  onCopyDate?: (sourceDate: string) => void;
  onApplyNamed?: (namedMealId: string) => void;
  onSaveNamed?: () => void;
  onShareMeal?: () => void;
  onShareNamed?: (namedMealId: string) => void;
  onDeleteNamed?: (namedMealId: string, name: string) => void;
  onFillTemplate?: () => void;
  copyBusy?: boolean;
  readOnly?: boolean;
  wrapItemNames?: boolean;
  proteinShare?: ReactNode;
  defaultFoldedEmpty?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const { density } = useDiaryDensity();
  const compact = density === "compact";
  const router = useRouter();
  const [expandedEmpty, setExpandedEmpty] = useState(false);
  const holdFired = useRef(false);
  const holdTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (holdTimer.current != null) {
        window.clearTimeout(holdTimer.current);
        holdTimer.current = null;
      }
    };
  }, []);
  const totals = sumMealItems(items);
  const copy =
    !readOnly &&
    date &&
    onCopyDate &&
    onApplyNamed &&
    onSaveNamed &&
    onDeleteNamed
      ? {
          date,
          onCopyDate,
          onApplyNamed,
          onSaveNamed,
          onShareMeal,
          onShareNamed,
          onDeleteNamed,
        }
      : null;
  const showAdd = !readOnly && Boolean(addHref);
  const showCapture =
    !readOnly &&
    Boolean(
      barcodeHref || plateHref || dictateHref || (aiText && mealId && logDate),
    );
  const showFill = !readOnly && Boolean(onFillTemplate);
  const compactActionsRow =
    compact && items.length > 0 && showAdd && showFill && !showCapture;
  const yesterdaySource =
    items.length === 0 && date && onCopyDate
      ? yesterdayMealSource(date, mealType, copyDays ?? [])
      : null;
  const isFoldedEmpty =
    defaultFoldedEmpty && items.length === 0 && !expandedEmpty;

  if (isFoldedEmpty) {
    return (
      <section
        className={cn(
          "card-surface flex min-w-0 items-center justify-between gap-2 px-3.5",
          compact ? "py-2" : "py-2.5",
          className,
        )}
        style={style}
      >
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl py-1 text-left transition-colors hover:text-foreground active:scale-[0.99] motion-reduce:transition-none"
          aria-expanded={false}
          onClick={() => {
            haptic("tick");
            setExpandedEmpty(true);
          }}
        >
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-[0.6875rem] bg-muted/75 text-muted-foreground"
          >
            <MealTypeMark mealType={mealType} />
          </span>
          <span className="truncate text-base font-medium tracking-tight text-foreground/85">
            {getMealLabel(mealType)}
          </span>
          <ChevronDown
            aria-hidden
            className="size-4 shrink-0 text-muted-foreground/55"
          />
        </button>
        <div className="flex shrink-0 items-center gap-1.5">
          {showFill && onFillTemplate ? (
            <Button
              type="button"
              variant="outline"
              size="xs"
              className="h-8 rounded-lg px-2.5 text-xs font-medium text-muted-foreground"
              disabled={copyBusy}
              onClick={() => onFillTemplate()}
            >
              Шаблон
            </Button>
          ) : null}
          {showAdd && addHref ? (
            <Link
              href={addHref}
              className={cn(
                buttonVariants({ variant: "secondary", size: "xs" }),
                "h-8 gap-1 rounded-lg bg-primary/10 px-2.5 text-xs font-semibold text-primary hover:bg-primary/16",
              )}
            >
              <Plus className="size-3.5" aria-hidden />
              Добавить
            </Link>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section
      className={cn(
        "card-surface flex min-w-0 flex-col px-4",
        compact ? "gap-1.5 py-2" : "gap-3 py-4",
        className,
      )}
      style={style}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {compact ? (
            <MealTypeMark mealType={mealType} />
          ) : (
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-inset ring-primary/14"
            >
              <MealTypeMark mealType={mealType} />
            </span>
          )}
          <div className="min-w-0">
            <h2
              className={cn(
                "truncate font-semibold tracking-tight",
                compact ? "text-base leading-tight" : "text-lg leading-snug",
              )}
            >
              {getMealLabel(mealType)}
            </h2>
            {items.length > 0 ? (
              <p className="font-num truncate text-xs font-medium leading-tight text-muted-foreground">
                Б {formatMacro(totals.protein)} · Ж {formatMacro(totals.fat)} ·
                У {formatMacro(totals.carbs)}
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {items.length > 0 ? (
            <p className="font-num text-base font-bold">
              {formatKcal(totals.kcal)}{" "}
              <span className="font-sans text-xs font-medium text-muted-foreground">
                ккал
              </span>
            </p>
          ) : null}
          {copy ? (
            <MealCopyActions
              date={copy.date}
              mealType={mealType}
              hasItems={items.length > 0}
              copyDays={copyDays ?? []}
              namedMeals={namedMeals ?? []}
              busy={copyBusy}
              onCopyDate={copy.onCopyDate}
              onApplyNamed={copy.onApplyNamed}
              onSaveNamed={copy.onSaveNamed}
              onShareMeal={copy.onShareMeal}
              onShareNamed={copy.onShareNamed}
              onDeleteNamed={copy.onDeleteNamed}
            />
          ) : null}
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {mealEmptyLine(mealType)}
        </p>
      ) : onReorderItems && !readOnly ? (
        <SortableList
          items={items}
          disabled={copyBusy}
          onReorder={onReorderItems}
          renderItem={(item) => (
            <MealItemRow
              item={item}
              wrapName={wrapItemNames}
              href={itemHref ? itemHref(item) : undefined}
              onDelete={onDeleteItem ? () => onDeleteItem(item) : undefined}
              onEditGrams={
                onEditItemGrams ? () => onEditItemGrams(item) : undefined
              }
              onStepPiece={
                onStepPiece
                  ? (direction) => onStepPiece(item, direction)
                  : undefined
              }
            />
          )}
        />
      ) : (
        <div className="flex flex-col divide-y divide-border/35">
          {items.map((item) => (
            <MealItemRow
              key={item.id}
              item={item}
              wrapName={wrapItemNames}
              href={readOnly || !itemHref ? undefined : itemHref(item)}
              onDelete={
                readOnly || !onDeleteItem ? undefined : () => onDeleteItem(item)
              }
              onEditGrams={
                readOnly || !onEditItemGrams
                  ? undefined
                  : () => onEditItemGrams(item)
              }
              onStepPiece={
                readOnly || !onStepPiece
                  ? undefined
                  : (direction) => onStepPiece(item, direction)
              }
            />
          ))}
        </div>
      )}

      {!compact && items.length > 0 && proteinShare != null ? (
        typeof proteinShare === "string" ? (
          <p className="text-xs text-muted-foreground tabular-nums">
            {proteinShare}
          </p>
        ) : (
          proteinShare
        )
      ) : null}

      {showFill || showAdd || showCapture ? (
        <div
          className={cn(
            "flex gap-2",
            compactActionsRow ? "flex-row *:min-w-0 *:flex-1" : "flex-col",
          )}
        >
          {yesterdaySource && onCopyDate && showAdd ? (
            <Button
              type="button"
              className={cn("w-full", mealActionButtonClass)}
              disabled={copyBusy}
              onClick={() => onCopyDate(yesterdaySource)}
            >
              {repeatYesterdayMealLabel(mealType)}
            </Button>
          ) : null}
          {showAdd || showCapture ? (
            <MealLogActions
              addHref={showAdd ? addHref : undefined}
              addProminent={showAdd && items.length === 0 && !yesterdaySource}
              barcodeHref={showCapture ? barcodeHref : undefined}
              plateHref={showCapture ? plateHref : undefined}
              dictateHref={showCapture ? dictateHref : undefined}
              foldCapture={items.length > 0}
              textLog={
                showCapture && aiText && mealId && logDate
                  ? {
                      date: logDate,
                      mealId,
                      busy: logBusy,
                    }
                  : undefined
              }
            />
          ) : null}
          {showFill && onFillTemplate && items.length === 0 ? (
            <Button
              type="button"
              variant="outline"
              className={cn("w-full", mealActionButtonClass)}
              disabled={copyBusy}
              onPointerDown={() => {
                holdFired.current = false;
                holdTimer.current = window.setTimeout(() => {
                  holdFired.current = true;
                  router.push("/settings/meals");
                }, 500);
              }}
              onPointerUp={() => {
                if (holdTimer.current != null) {
                  window.clearTimeout(holdTimer.current);
                  holdTimer.current = null;
                }
              }}
              onPointerLeave={() => {
                if (holdTimer.current != null) {
                  window.clearTimeout(holdTimer.current);
                  holdTimer.current = null;
                }
              }}
              onPointerCancel={() => {
                if (holdTimer.current != null) {
                  window.clearTimeout(holdTimer.current);
                  holdTimer.current = null;
                }
              }}
              onClick={() => {
                if (holdFired.current) {
                  holdFired.current = false;
                  return;
                }
                onFillTemplate?.();
              }}
            >
              Из шаблона
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
