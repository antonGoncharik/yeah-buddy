"use client";

import { Plus, Type } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { lumpHref } from "@/entities/day";
import { cn } from "@/shared/lib/core";
import { Button } from "@/shared/ui/button";
import {
  mealActionBarClass,
  mealActionIconSegmentClass,
  mealActionPrimarySegmentClass,
} from "./meal-action-bar";
import { MealDictateLink, MealPlateLink } from "./meal-item-row";
import { TodayTextMealForm } from "./today-text-meal-log";

export function MealLogActions({
  addHref,
  addProminent = false,
  lumpHrefBase,
  lumpQuery = "",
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
  plateHref?: string;
  dictateHref?: string;
  textLog?: {
    date: string;
    mealId: string;
    busy?: boolean;
  };
  /** Meal already has food: photo, voice and text stay behind one tap. */
  foldCapture?: boolean;
  className?: string;
}) {
  const [textOpen, setTextOpen] = useState(false);
  const [captureOpen, setCaptureOpen] = useState(false);
  const showText = textLog != null;
  const captureFolded = foldCapture && !captureOpen;
  const hasPrimary = Boolean(addHref || lumpHrefBase);
  const sideCount =
    (plateHref ? 1 : 0) + (dictateHref ? 1 : 0) + (showText ? 1 : 0);
  if (!hasPrimary && sideCount === 0) {
    return null;
  }
  const lumpLabel = lumpQuery.trim();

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

        {captureFolded && sideCount > 0 ? (
          <Button
            type="button"
            variant="ghost"
            aria-label="Фото, голос или текст"
            aria-expanded={false}
            className={cn(
              mealActionIconSegmentClass,
              "w-auto px-3 text-sm font-medium",
            )}
            onClick={() => setCaptureOpen(true)}
          >
            Ещё
          </Button>
        ) : null}
        {!captureFolded && plateHref ? (
          <MealPlateLink
            href={plateHref}
            compact
            segmentClassName={mealActionIconSegmentClass}
          />
        ) : null}
        {!captureFolded && dictateHref ? (
          <MealDictateLink
            href={dictateHref}
            compact
            segmentClassName={mealActionIconSegmentClass}
          />
        ) : null}
        {!captureFolded && showText ? (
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
