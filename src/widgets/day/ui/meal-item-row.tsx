"use client";

import { Camera, Mic, Minus, Plus, Scale } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { lumpHref } from "@/entities/day";
import { namedPieceCount } from "@/entities/food";
import { formatGrams, formatKcal, formatMacro } from "@/entities/nutrition";
import { cn, useRepeatPress } from "@/shared/lib/core";
import { buttonVariants } from "@/shared/ui/button";
import { SmoothCollapse } from "@/shared/ui/smooth-collapse";
import { SwipeToDeleteRow } from "@/shared/ui/swipe-to-delete";
import {
  mealActionFullButtonClass,
  mealActionIconSegmentClass,
  mealActionPrimarySegmentClass,
} from "./meal-action-bar";

export interface MealLine {
  id: string;
  name: string;
  grams: number;
  protein: number;
  fat: number;
  carbs: number;
  kcal: number;
  lump?: boolean;
  pieceGrams?: number | null;
  pieceLabel?: string | null;
}

export function MealItemRow({
  item,
  href,
  onDelete,
  onEditGrams,
  onStepPiece,
  wrapName = false,
}: {
  item: MealLine;
  href?: string;
  onDelete?: () => void;
  /** Open the portion sheet, or the calorie editor for a lump. */
  onEditGrams?: () => void;
  /** Add or remove one named piece. Zero is the caller's delete. */
  onStepPiece?: (direction: -1 | 1) => void;
  /** Show the full product name (multi-line); default is one truncated line. */
  wrapName?: boolean;
}) {
  const [macrosOpen, setMacrosOpen] = useState(false);
  const macros = `Б ${formatMacro(item.protein)} · Ж ${formatMacro(item.fat)} · У ${formatMacro(item.carbs)}`;
  const showMacros = macrosOpen || Boolean(item.lump);
  const gramsLabel = item.grams > 0 ? `${formatGrams(item.grams)} г` : null;
  const pieceCount =
    item.lump || !onStepPiece || !onEditGrams
      ? null
      : namedPieceCount(item.grams, item.pieceGrams, item.pieceLabel);
  const nameClassName = cn(
    "block min-w-0 rounded-xl px-1 py-2 text-[0.9375rem] font-medium leading-snug",
    wrapName ? "break-words" : "truncate",
    href &&
      "transition-colors duration-200 ease-[var(--ease-out-soft)] hover:bg-muted/60",
  );

  return (
    <SwipeToDeleteRow
      onDelete={onDelete}
      deleteLabel={`Удалить ${item.name}`}
      onSwipeRight={onEditGrams}
      swipeRightLabel={item.lump ? "Править" : "Граммы"}
      swipeRightIcon={<Scale className="size-3.5" aria-hidden />}
      className="-mx-1 px-1"
    >
      <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-2 py-0.5">
        {href ? (
          <Link href={href} className={nameClassName}>
            {item.name}
          </Link>
        ) : (
          <p className={nameClassName}>{item.name}</p>
        )}
        {pieceCount != null && onStepPiece && onEditGrams ? (
          <PieceStepper
            count={pieceCount}
            onEdit={onEditGrams}
            onStep={onStepPiece}
          />
        ) : gramsLabel ? (
          onEditGrams ? (
            <button
              type="button"
              className="font-num inline-flex min-h-9 items-center justify-center rounded-lg bg-muted/65 px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              onClick={onEditGrams}
            >
              {gramsLabel}
            </button>
          ) : (
            <span className="font-num px-1.5 text-right text-xs font-medium text-muted-foreground">
              {gramsLabel}
            </span>
          )
        ) : (
          <span />
        )}
        {item.lump ? (
          <span className="font-num min-w-11 px-1 text-right text-[0.9375rem] font-semibold">
            {formatKcal(item.kcal)}
          </span>
        ) : (
          <button
            type="button"
            aria-expanded={macrosOpen}
            aria-label={`${formatKcal(item.kcal)} ккал, БЖУ`}
            className={cn(
              "font-num inline-flex min-h-9 min-w-11 items-center justify-end rounded-lg px-1.5 text-right text-[0.9375rem] font-semibold transition-colors",
              macrosOpen
                ? "bg-primary/12 text-primary"
                : "text-foreground hover:bg-muted/60",
            )}
            onClick={() => setMacrosOpen((open) => !open)}
          >
            {formatKcal(item.kcal)}
          </button>
        )}
      </div>
      <SmoothCollapse open={showMacros}>
        <p className="font-num px-1 pb-1.5 text-xs font-medium text-muted-foreground">
          {macros}
        </p>
      </SmoothCollapse>
    </SwipeToDeleteRow>
  );
}

function PieceStepper({
  count,
  onEdit,
  onStep,
}: {
  count: number;
  onEdit: () => void;
  onStep: (direction: -1 | 1) => void;
}) {
  const less = useRepeatPress(() => onStep(-1));
  const more = useRepeatPress(() => onStep(1));
  return (
    <div
      className="flex items-stretch overflow-hidden rounded-xl bg-muted/65"
      onTouchStart={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        aria-label="На порцию меньше"
        className="inline-flex size-11 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
        {...less}
      >
        <Minus className="size-4" aria-hidden />
      </button>
      <button
        type="button"
        className="font-num inline-flex h-11 min-w-10 items-center justify-center px-1 text-sm font-semibold text-foreground"
        aria-label={`${count}, изменить граммы`}
        onClick={onEdit}
      >
        {count}
      </button>
      <button
        type="button"
        aria-label="На порцию больше"
        className="inline-flex size-11 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95"
        {...more}
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}

export function MealAddLink({
  href,
  prominent = false,
  className,
}: {
  href: string;
  prominent?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        buttonVariants({ variant: prominent ? "default" : "outline" }),
        mealActionFullButtonClass,
        className,
      )}
    >
      <Plus className="size-4" aria-hidden />
      Добавить
    </Link>
  );
}

export function MealPlateLink({
  href,
  compact = false,
  segmentClassName,
}: {
  href: string;
  compact?: boolean;
  segmentClassName?: string;
}) {
  return (
    <Link
      href={href}
      aria-label="Фото тарелки"
      className={cn(
        segmentClassName,
        !segmentClassName &&
          buttonVariants({ variant: compact ? "outline" : "ghost" }),
        !segmentClassName && compact
          ? cn(mealActionIconSegmentClass, "rounded-xl")
          : null,
        !segmentClassName && !compact
          ? cn(
              mealActionPrimarySegmentClass,
              "shrink rounded-xl px-2 text-muted-foreground",
            )
          : null,
      )}
    >
      <Camera aria-hidden />
      {compact ? null : "Фото тарелки"}
    </Link>
  );
}

export function MealDictateLink({
  href,
  compact = false,
  segmentClassName,
}: {
  href: string;
  compact?: boolean;
  segmentClassName?: string;
}) {
  return (
    <Link
      href={href}
      aria-label="Голосом"
      className={cn(
        segmentClassName,
        !segmentClassName &&
          buttonVariants({ variant: compact ? "outline" : "ghost" }),
        !segmentClassName && compact
          ? cn(mealActionIconSegmentClass, "rounded-xl")
          : null,
        !segmentClassName && !compact
          ? cn(
              mealActionPrimarySegmentClass,
              "shrink rounded-xl px-2 text-muted-foreground",
            )
          : null,
      )}
    >
      <Mic aria-hidden />
      {compact ? null : "Голосом"}
    </Link>
  );
}

export function MealLumpLink({
  href,
  query,
}: {
  href: string;
  query?: string;
}) {
  const trimmed = query?.trim() ?? "";
  return (
    <Link
      href={lumpHref(href, trimmed)}
      className={cn(
        buttonVariants({ variant: "outline" }),
        mealActionFullButtonClass,
      )}
    >
      {trimmed ? (
        `Записать «${trimmed}»`
      ) : (
        <>
          <Plus className="size-4" aria-hidden />
          Быстрая запись
        </>
      )}
    </Link>
  );
}
