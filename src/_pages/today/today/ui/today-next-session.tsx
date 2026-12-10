"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";

import type { HubSessionState } from "@/entities/workout";
import { DumbbellDoodle } from "@/shared/ui/doodles";
import { MarkBadge } from "@/shared/ui/mark-badge";

export function TodayNextSession({
  peek,
  date,
  isFuture = false,
}: {
  peek: HubSessionState | null;
  date?: string;
  isFuture?: boolean;
}) {
  const scheduledForDate = date
    ? peek?.scheduleDays.find((day) => day.date === date && day.isTraining)
    : peek?.scheduleDays.find((day) => day.isTraining && day.templateName);
  const template = peek?.nextTemplate;
  const title = isFuture
    ? (scheduledForDate?.templateName ?? template?.name ?? null)
    : (template?.name ?? null);
  if (!title) {
    return null;
  }

  const count = template?.exercises.length ?? 0;
  const countLabel =
    count === 0
      ? null
      : count === 1
        ? "1 упражнение"
        : count >= 2 && count <= 4
          ? `${count} упражнения`
          : `${count} упражнений`;
  const lead = isFuture ? "По плану в зале" : "Сегодня в зале";

  return (
    <Link
      href="/workouts"
      className="card-surface group flex items-center gap-3 px-3.5 py-2.5 transition-[background-color,transform] duration-200 ease-[var(--ease-out-soft)] hover:bg-muted/40 active:scale-[0.99]"
    >
      <MarkBadge className="size-9 rounded-xl">
        <DumbbellDoodle className="h-3 w-6" />
      </MarkBadge>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-semibold tracking-tight">
          {title}
        </span>
        <span className="block truncate text-xs font-medium text-muted-foreground">
          {countLabel ? `${lead} · ${countLabel}` : lead}
        </span>
      </span>
      <ChevronRight
        className="size-4.5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  );
}
