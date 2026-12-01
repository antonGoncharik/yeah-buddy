"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { reviewHref } from "@/entities/ai";
import { REVIEW_LABEL } from "@/entities/workout";
import { REVIEW_CTA_HINT } from "@/shared/lib/core";

export function ReviewCta({
  from,
  onOpen,
}: {
  from: string;
  onOpen?: () => void;
}) {
  return (
    <Link
      href={reviewHref(from)}
      className="card-surface group animate-rise flex items-center gap-3.5 border-primary/20 bg-[color-mix(in_oklch,var(--primary)_5%,var(--card))] px-4 py-3.5 transition-colors hover:bg-[color-mix(in_oklch,var(--primary)_9%,var(--card))]"
      onClick={onOpen}
    >
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold tracking-tight">
          {REVIEW_LABEL}
        </span>
        <span className="mt-0.5 block text-sm text-muted-foreground">
          {REVIEW_CTA_HINT}
        </span>
      </span>
      <ChevronRight
        className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}
