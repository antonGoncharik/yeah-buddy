"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { memo } from "react";
import {
  formatBodyWeight,
  formatIsoDate,
  todayHistoryDayHref,
  useDiaryDensity,
} from "@/entities/day";
import type { DayHistoryRow, MacroMetric } from "@/entities/nutrition";
import {
  DAY_TYPE_LABELS,
  formatKcal,
  macroOverGoal,
} from "@/entities/nutrition";
import { CATCH_UP_MARK, cn } from "@/shared/lib/core";
import { DayTypeMark } from "@/shared/ui/day-type-mark";
import { MarkBadge } from "@/shared/ui/mark-badge";
import { MeterBar } from "@/shared/ui/meter-bar";

export const NutritionHistoryDayRow = memo(function NutritionHistoryDayRow({
  item,
  fromSettings,
}: {
  item: DayHistoryRow;
  fromSettings: boolean;
}) {
  const { density } = useDiaryDensity();
  const compact = density === "compact";

  return (
    <Link
      href={todayHistoryDayHref(item.date, fromSettings)}
      className={cn(
        "card-surface flex items-center gap-3 px-4 transition-colors hover:bg-muted/35",
        compact ? "py-2.5" : "py-3.5",
      )}
    >
      <MarkBadge className={cn("rounded-xl", compact ? "size-8" : "size-9")}>
        <DayTypeMark training={item.is_training_day} />
      </MarkBadge>
      <span
        className={cn(
          "flex min-w-0 flex-1 flex-col",
          compact ? "gap-1" : "gap-2",
        )}
      >
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-base font-semibold tracking-tight capitalize">
            {formatIsoDate(item.date, compact ? "d MMMM" : "EEEE, d MMMM")}
          </span>
          {compact ? null : (
            <span className="text-xs font-medium text-muted-foreground">
              {item.is_training_day
                ? DAY_TYPE_LABELS.training
                : DAY_TYPE_LABELS.rest}
              {item.caught_up ? ` · ${CATCH_UP_MARK}` : null}
            </span>
          )}
        </div>
        <p className="font-num text-xs font-medium">
          <span className="font-semibold text-foreground">
            {formatKcal(item.fact_kcal)}
          </span>
          <span className="text-muted-foreground">
            {" "}
            / {formatKcal(item.target_kcal)} ккал
          </span>
          {item.body_weight == null
            ? null
            : ` · ${formatBodyWeight(item.body_weight)} кг`}
          {item.waist_cm == null
            ? null
            : ` · ${formatBodyWeight(item.waist_cm)} см`}
        </p>
        {compact ? null : (
          <div className="flex flex-col gap-1.5">
            <MiniBar
              metric="protein"
              fact={item.fact_protein}
              plan={item.target_protein}
              barClass="bg-[var(--macro-protein)]"
            />
            <MiniBar
              metric="fat"
              fact={item.fact_fat}
              plan={item.target_fat}
              barClass="bg-[var(--macro-fat)]"
              warnOverflow
            />
            <MiniBar
              metric="carbs"
              fact={item.fact_carbs}
              plan={item.target_carbs}
              barClass="bg-[var(--macro-carbs)]"
              warnOverflow
            />
          </div>
        )}
      </span>
      <ChevronRight
        className="size-5 shrink-0 text-muted-foreground"
        aria-hidden
      />
    </Link>
  );
});

function MiniBar({
  metric,
  fact,
  plan,
  barClass,
  warnOverflow = false,
}: {
  metric: MacroMetric;
  fact: number;
  plan: number;
  barClass: string;
  warnOverflow?: boolean;
}) {
  const ratio = plan > 0 ? Math.min(fact / plan, 1) : 0;
  const overflow = warnOverflow && macroOverGoal(fact, plan, metric);

  return (
    <MeterBar
      ratio={Math.max(ratio, fact > 0 ? 0.04 : 0)}
      barClass={barClass}
      overflow={overflow}
      size="sm"
    />
  );
}
