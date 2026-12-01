"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { formatIsoDate, useDiaryDensity } from "@/entities/day";
import type { RecentWorkoutSession } from "@/entities/workout";
import { SESSION_STATUS_LABELS, WORKOUT_KIND_LABELS } from "@/entities/workout";
import { cn } from "@/shared/lib/core";
import { SessionCloseTrail } from "@/widgets/workout";

export function WorkoutHistoryRow({ item }: { item: RecentWorkoutSession }) {
  const { density } = useDiaryDensity();
  const compact = density === "compact";
  const name =
    item.template_name ?? WORKOUT_KIND_LABELS[item.session.workout_type];

  return (
    <Link
      href={`/workouts/sessions/${item.session.id}`}
      className={cn(
        "flex items-center gap-3 transition-colors hover:bg-muted/40",
        compact ? "py-2.5" : "py-3.5",
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 truncate text-base font-medium">{name}</span>
          <span className="font-num shrink-0 text-xs font-medium text-muted-foreground">
            {formatIsoDate(item.session.session_date, "EEE d")}
          </span>
        </span>
        {item.summary || item.close_kind ? (
          <SessionCloseTrail
            summary={item.summary}
            closeKind={item.close_kind}
          />
        ) : item.session.status !== "completed" ? (
          <span className="mt-0.5 block text-sm text-muted-foreground">
            {SESSION_STATUS_LABELS[item.session.status]}
          </span>
        ) : null}
      </span>
      <ChevronRight
        className="size-5 shrink-0 text-muted-foreground"
        aria-hidden
      />
    </Link>
  );
}
