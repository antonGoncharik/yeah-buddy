"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";

import type { HubSessionState } from "@/entities/workout";
import { DumbbellDoodle } from "@/shared/ui/doodles";
import { MarkBadge } from "@/shared/ui/mark-badge";

export function TodayNextSession({ peek }: { peek: HubSessionState | null }) {
  const template = peek?.nextTemplate;
  if (!template) {
    return null;
  }

  const count = template.exercises.length;
  const countLabel =
    count === 1
      ? "1 упражнение"
      : count >= 2 && count <= 4
        ? `${count} упражнения`
        : `${count} упражнений`;

  return (
    <Link
      href="/workouts"
      className="card-surface group flex items-center gap-3 px-4 py-3 transition-[background-color,transform] duration-200 ease-[var(--ease-out-soft)] hover:bg-muted/40 active:scale-[0.99]"
    >
      <MarkBadge className="size-9 rounded-xl">
        <DumbbellDoodle className="h-3 w-6" />
      </MarkBadge>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-semibold tracking-tight">
          {template.name}
        </span>
        <span className="block truncate text-xs font-medium text-muted-foreground">
          Сегодня в зале · {countLabel}
        </span>
      </span>
      <ChevronRight
        className="size-4.5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}
