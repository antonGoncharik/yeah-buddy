"use client";

import { useState } from "react";
import type { ReviewText } from "@/entities/ai";
import { formatIsoDate } from "@/entities/day";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { FoldChevron } from "@/shared/ui/fold-chevron";
import { SmoothCollapse } from "@/shared/ui/smooth-collapse";

export function ReviewTextCard({
  review,
  label,
  muted = false,
  defaultOpen = false,
}: {
  review: ReviewText & { from?: string; to?: string };
  label?: string;
  muted?: boolean;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const rangeLabel = reviewRangeLabel(review.from, review.to);

  return (
    <section
      className={cn(
        "card-surface animate-rise px-4 py-4",
        muted ? "opacity-88" : "border-primary/20",
      )}
    >
      <button
        type="button"
        className="flex w-full items-start gap-3 text-left"
        aria-expanded={open}
        onClick={() => {
          haptic("tick");
          setOpen((current) => !current);
        }}
      >
        <span className="min-w-0 flex-1">
          {label || rangeLabel ? (
            <p className="text-xs font-medium text-muted-foreground">
              {label}
              {label && rangeLabel ? " · " : null}
              {rangeLabel}
            </p>
          ) : null}
          <h2
            className={cn(
              "font-semibold tracking-tight",
              muted ? "text-lg" : "text-xl",
              (label || rangeLabel) && "mt-1",
            )}
          >
            {review.headline}
          </h2>
        </span>
        <FoldChevron open={open} />
      </button>
      <SmoothCollapse open={open}>
        <div className="mt-4 flex flex-col gap-4">
          <ul className="flex flex-col gap-3.5">
            {review.observations.map((item, index) => (
              <li key={item} className="flex gap-3 text-base leading-relaxed">
                <span className="font-num mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                  {index + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          {review.watch.length > 0 ? (
            <div className="surface-inset flex flex-col gap-2.5 px-4 py-3.5">
              <p className="text-xs font-semibold tracking-wide text-primary uppercase">
                Фокус дальше
              </p>
              <ul className="flex flex-col gap-2.5">
                {review.watch.map((item) => (
                  <li key={item} className="text-base leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </SmoothCollapse>
    </section>
  );
}

function reviewRangeLabel(from?: string, to?: string): string | null {
  if (!from || !to) {
    return null;
  }

  return `${formatIsoDate(from, "d MMM")} – ${formatIsoDate(to, "d MMM")}`;
}
