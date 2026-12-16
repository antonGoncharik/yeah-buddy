"use client";

import { Camera, Mic, Plus, ScanBarcode, Tag, Type } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { lumpHref } from "@/entities/day";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import {
  mealActionBarClass,
  mealActionIconSegmentClass,
  mealActionPrimarySegmentClass,
} from "./meal-action-bar";
import { mealCaptureFoldLabel } from "./meal-capture-label";
import { MealDictateLink, MealPlateLink } from "./meal-item-row";
import { MealLabelButton, MealLabelScan } from "./meal-label-button";
import { TodayTextMealForm } from "./today-text-meal-log";

const captureTileClass =
  "inline-flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-xl bg-transparent px-1 py-1 text-[11px] leading-none font-medium text-muted-foreground transition-[background-color,color,transform] duration-200 ease-[var(--ease-out-soft)] hover:bg-muted/50 hover:text-foreground active:scale-[0.97] [&_svg]:size-4 [&_svg]:shrink-0";

export function MealLogActions({
  addHref,
  addProminent = false,
  lumpHrefBase,
  lumpQuery = "",
  barcodeHref,
  labelHref,
  plateHref,
  dictateHref,
  textLog,
  foldCapture = false,
  className,
}: {
  addHref?: string;
  addProminent?: boolean;
  lumpHrefBase?: string;
  lumpQuery?: string;
  barcodeHref?: string;
  /** New-product screen for this meal. The label photo fills it. */
  labelHref?: string;
  plateHref?: string;
  dictateHref?: string;
  textLog?: {
    date: string;
    mealId: string;
    busy?: boolean;
  };
  /** Meal already has food: capture shortcuts stay behind one tap. */
  foldCapture?: boolean;
  className?: string;
}) {
  const [textOpen, setTextOpen] = useState(false);
  const [labelOpen, setLabelOpen] = useState(false);
  const [captureOpen, setCaptureOpen] = useState(false);
  const showText = textLog != null;
  const hasPrimary = Boolean(addHref || lumpHrefBase);
  const sideCount =
    (barcodeHref ? 1 : 0) +
    (labelHref ? 1 : 0) +
    (plateHref ? 1 : 0) +
    (dictateHref ? 1 : 0) +
    (showText ? 1 : 0);
  if (!hasPrimary && sideCount === 0) {
    return null;
  }
  const useTray = foldCapture || sideCount >= 4;
  const showTray = useTray && (!foldCapture || captureOpen) && sideCount > 0;
  const showInline = !useTray && sideCount > 0;
  const lumpLabel = lumpQuery.trim();
  const trayCols =
    sideCount > 4
      ? "grid-cols-3"
      : sideCount === 4
        ? "grid-cols-4"
        : sideCount === 3
          ? "grid-cols-3"
          : sideCount === 2
            ? "grid-cols-2"
            : "grid-cols-1";
  const foldLabel = mealCaptureFoldLabel({
    plate: Boolean(plateHref),
    voice: Boolean(dictateHref),
    barcode: Boolean(barcodeHref),
    label: Boolean(labelHref),
    text: showText,
  });

  function toggleLabel() {
    setTextOpen(false);
    setLabelOpen((open) => !open);
  }

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <div className={cn(mealActionBarClass, hasPrimary ? "w-full" : "w-fit")}>
        {addHref ? (
          <Link
            href={addHref}
            className={cn(
              mealActionPrimarySegmentClass,
              addProminent
                ? "border-transparent bg-primary text-primary-foreground shadow-[0_1px_2px_oklch(0.2_0.04_45/18%),inset_0_1px_0_oklch(1_0_0/18%)] hover:bg-primary/90"
                : "text-foreground hover:bg-muted/80",
            )}
          >
            <Plus className="size-4 shrink-0" aria-hidden />
            Добавить
          </Link>
        ) : null}
        {lumpHrefBase && !addHref ? (
          <Link
            href={lumpHref(lumpHrefBase, lumpQuery)}
            className={cn(
              mealActionPrimarySegmentClass,
              "text-foreground hover:bg-muted/80",
            )}
          >
            {lumpLabel ? (
              `Записать «${lumpLabel}»`
            ) : (
              <>
                <Plus className="size-4 shrink-0" aria-hidden />
                Быстрая запись
              </>
            )}
          </Link>
        ) : null}

        {foldCapture && sideCount > 0 ? (
          <Button
            type="button"
            variant="ghost"
            aria-label={foldLabel}
            aria-expanded={captureOpen}
            className={cn(
              mealActionIconSegmentClass,
              "w-auto min-w-0 grid-flow-col gap-3 px-3.5",
              captureOpen &&
                "border-primary/25 bg-primary/12 text-primary hover:bg-primary/16 hover:text-primary",
            )}
            onClick={() => {
              haptic("tick");
              setCaptureOpen((open) => {
                if (open) {
                  setTextOpen(false);
                  setLabelOpen(false);
                }
                return !open;
              });
            }}
          >
            {plateHref ? <Camera className="size-4" aria-hidden /> : null}
            {dictateHref ? <Mic className="size-4" aria-hidden /> : null}
            {barcodeHref ? (
              <ScanBarcode className="size-4" aria-hidden />
            ) : null}
            {labelHref ? <Tag className="size-4" aria-hidden /> : null}
            {showText &&
            !plateHref &&
            !dictateHref &&
            !barcodeHref &&
            !labelHref ? (
              <Type className="size-4" aria-hidden />
            ) : null}
          </Button>
        ) : null}

        {showInline && barcodeHref ? (
          <Link
            href={barcodeHref}
            aria-label="Штрихкод"
            className={mealActionIconSegmentClass}
          >
            <ScanBarcode aria-hidden />
          </Link>
        ) : null}
        {showInline && labelHref ? (
          <MealLabelButton
            open={labelOpen}
            className={mealActionIconSegmentClass}
            onClick={toggleLabel}
          />
        ) : null}
        {showInline && plateHref ? (
          <MealPlateLink
            href={plateHref}
            compact
            segmentClassName={mealActionIconSegmentClass}
          />
        ) : null}
        {showInline && dictateHref ? (
          <MealDictateLink
            href={dictateHref}
            compact
            segmentClassName={mealActionIconSegmentClass}
          />
        ) : null}
        {showInline && showText ? (
          <Button
            type="button"
            variant="ghost"
            aria-label="Текстом"
            aria-pressed={textOpen}
            className={cn(
              mealActionIconSegmentClass,
              textOpen &&
                "border-primary/25 bg-primary/12 text-primary hover:bg-primary/16 hover:text-primary",
            )}
            onClick={() => setTextOpen((open) => !open)}
          >
            <Type aria-hidden />
          </Button>
        ) : null}
      </div>

      {showTray ? (
        <div className={cn("animate-fade grid gap-1.5", trayCols)}>
          {barcodeHref ? (
            <Link href={barcodeHref} className={captureTileClass}>
              <ScanBarcode aria-hidden />
              <span className="truncate">Штрихкод</span>
            </Link>
          ) : null}
          {labelHref ? (
            <MealLabelButton
              labeled
              open={labelOpen}
              className={captureTileClass}
              onClick={toggleLabel}
            />
          ) : null}
          {plateHref ? (
            <Link href={plateHref} className={captureTileClass}>
              <Camera aria-hidden />
              <span className="truncate">Фото</span>
            </Link>
          ) : null}
          {dictateHref ? (
            <Link href={dictateHref} className={captureTileClass}>
              <Mic aria-hidden />
              <span className="truncate">Голос</span>
            </Link>
          ) : null}
          {showText ? (
            <button
              type="button"
              aria-pressed={textOpen}
              className={cn(
                captureTileClass,
                textOpen &&
                  "border-primary/25 bg-primary/12 text-primary hover:bg-primary/16 hover:text-primary",
              )}
              onClick={() => {
                haptic("tick");
                setTextOpen((open) => !open);
              }}
            >
              <Type aria-hidden />
              <span className="truncate">Текст</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {labelOpen && labelHref ? <MealLabelScan href={labelHref} /> : null}

      {textOpen && textLog ? (
        <TodayTextMealForm
          date={textLog.date}
          mealId={textLog.mealId}
          busy={textLog.busy ?? false}
          embedded
          onDone={() => setTextOpen(false)}
        />
      ) : null}
    </div>
  );
}
