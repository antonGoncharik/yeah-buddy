"use client";

import type { ReactNode } from "react";
import {
  formatKcal,
  formatMacro,
  type GoalMetric,
  kcalOverGoal,
  macroOverGoal,
} from "@/entities/nutrition";
import { cn } from "@/shared/lib/core";
import { MeterBar } from "@/shared/ui/meter-bar";

export function MacroBar({
  label,
  metric,
  fact,
  plan,
  barClass,
  compact = false,
  kind = "macro",
  celebrateOverflow = false,
  icon,
}: {
  label: string;
  metric?: GoalMetric;
  fact: number;
  plan: number;
  barClass: string;
  compact?: boolean;
  kind?: "macro" | "kcal";
  /** Protein past the target stays its own color. Fat and carbs warn. */
  celebrateOverflow?: boolean;
  icon?: ReactNode;
}) {
  const resolvedMetric: GoalMetric =
    metric ??
    (kind === "kcal" ? "kcal" : celebrateOverflow ? "protein" : "fat");
  const overflow =
    resolvedMetric === "kcal"
      ? kcalOverGoal(fact, plan)
      : macroOverGoal(fact, plan, resolvedMetric);
  const warn = overflow && !celebrateOverflow;
  const ratio = plan > 0 ? Math.min(fact / plan, 1) : 0;
  const formatAmount = (value: number) =>
    kind === "kcal" ? formatKcal(value) : formatMacro(value);

  const meter = (
    <MeterBar
      ratio={ratio}
      barClass={barClass}
      overflow={warn}
      size="sm"
      valueNow={fact}
      valueMax={plan > 0 ? plan : 1}
      valueText={`${formatAmount(fact)} из ${formatAmount(plan)} ${label}`}
    />
  );

  if (compact) {
    return (
      <>
        <p className="font-medium whitespace-nowrap">{label}</p>
        <div className="min-w-0">{meter}</div>
        <span
          className={cn(
            "font-num text-right font-medium",
            warn ? "text-destructive" : "text-foreground",
          )}
        >
          {formatAmount(fact)}
        </span>
        <span className={cn(warn && "text-destructive")}>/</span>
        <span
          className={cn(
            "font-num text-muted-foreground",
            warn && "text-destructive",
          )}
        >
          {formatAmount(plan)}
        </span>
      </>
    );
  }

  return (
    <div className="surface-inset flex min-w-0 flex-col justify-between gap-2.5 rounded-2xl p-3">
      <div className="flex items-center justify-between gap-1">
        <span className="flex min-w-0 items-center gap-1.5">
          <span
            aria-hidden
            className={cn(
              "size-2 shrink-0 rounded-full",
              warn ? "bg-destructive" : barClass,
            )}
          />
          <span className="truncate text-[11px] font-semibold tracking-[0.04em] text-muted-foreground uppercase">
            {label}
          </span>
        </span>
        {icon}
      </div>

      <p
        className={cn(
          "font-num truncate text-lg font-bold leading-none",
          warn ? "text-destructive" : "text-foreground",
        )}
      >
        {formatAmount(fact)}
        {plan > 0 ? (
          <span className="ml-1 text-xs font-medium text-muted-foreground">
            /{formatAmount(plan)}
          </span>
        ) : null}
      </p>

      {meter}
    </div>
  );
}
