"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/core";
import { DumbbellDoodle } from "@/shared/ui/doodles";
import { MarkBadge } from "@/shared/ui/mark-badge";

export function WorkoutsHubSessionLink({
  href,
  compact,
  eyebrow,
  title,
  titleClassName,
  footer,
  className,
}: {
  href: string;
  compact: boolean;
  eyebrow: ReactNode;
  title: ReactNode;
  titleClassName?: string;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "card-surface group flex items-center gap-3.5 border-primary/20 bg-[color-mix(in_oklch,var(--primary)_5%,var(--card))] px-5 transition-[background-color,transform] duration-200 ease-[var(--ease-out-soft)] hover:bg-[color-mix(in_oklch,var(--primary)_9%,var(--card))] active:scale-[0.99]",
        compact ? "py-3" : "py-4",
        className,
      )}
    >
      <MarkBadge>
        <DumbbellDoodle />
      </MarkBadge>
      <span className="min-w-0 flex-1">
        <div className="text-xs font-semibold tracking-[0.04em] uppercase">
          {eyebrow}
        </div>
        <h2
          className={cn(
            "mt-0.5 text-xl font-bold tracking-[-0.02em]",
            titleClassName,
          )}
        >
          {title}
        </h2>
        {footer}
      </span>
      <ChevronRight
        className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}
