"use client";

import { useEffect, useMemo, useRef } from "react";

import { useDiaryDensity } from "@/entities/day";
import type {
  SessionExerciseDetail,
  SessionTrackInfo,
  SetDraft,
  WorkoutSet,
} from "@/entities/workout";
import {
  buildSessionExerciseDisplay,
  historicalLiftMax,
  liveSetMaxBadge,
  visibleWorkLoad,
} from "@/entities/workout";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { SortableIndex } from "@/shared/ui/sortable-list";
import { SessionExerciseRowHeader } from "./session-exercise-row-header";
import { SessionExerciseRowMeta } from "./session-exercise-row-meta";
import { SessionExerciseSetSections } from "./session-exercise-set-sections";

export function SessionExerciseRow({
  item,
  quiet = false,
  compact = false,
  openSetIds,
  warmupOpen,
  disabled,
  showActual,
  drafts,
  onOpenSets,
  onToggleWarmup,
  onDraft,
  onRemove,
  onSwap,
  onOfferTemplate,
  templateId = null,
  onToggleSet,
  onLogSet,
  onLogPlan,
  onAddSet,
  onDropSet,
  testSetId = null,
  paired = false,
  supersetBadge = null,
  pairName = null,
  onPair,
  track = null,
  priorPeak = null,
  priorOn = null,
  priorE1rm = null,
}: {
  item: SessionExerciseDetail;
  quiet?: boolean;
  compact?: boolean;
  track?: SessionTrackInfo | null;
  openSetIds: string[];
  warmupOpen: boolean;
  disabled: boolean;
  showActual: boolean;
  drafts: Record<string, SetDraft>;
  onOpenSets: (ids: string[]) => void;
  onToggleWarmup: () => void;
  onDraft: (setId: string, patch: Partial<SetDraft>) => void;
  onRemove?: () => void;
  onSwap?: (sessionExerciseId: string, exerciseId: string) => Promise<boolean>;
  onOfferTemplate?: (offer: {
    fromExerciseId: string;
    exerciseId: string;
    name: string;
  }) => void;
  templateId?: string | null;
  onToggleSet?: (set: WorkoutSet) => void;
  onLogSet?: (set: WorkoutSet, draft: SetDraft) => void;
  onLogPlan?: () => void;
  onAddSet?: () => void;
  onDropSet?: (setId: string) => void;
  testSetId?: string | null;
  paired?: boolean;
  supersetBadge?: string | null;
  pairName?: string | null;
  onPair?: () => void;
  priorPeak?: number | null;
  priorOn?: string | null;
  priorE1rm?: number | null;
}) {
  const { density } = useDiaryDensity();
  const diaryCompact = density === "compact";
  const display = useMemo(
    () =>
      buildSessionExerciseDisplay({
        item,
        track: track ?? null,
        openSetIds,
        warmupOpen,
        showActual,
        drafts,
        priorPeak: priorPeak ?? null,
        priorOn: priorOn ?? null,
        hasLogPlan: onLogPlan != null,
      }),
    [
      drafts,
      item,
      onLogPlan,
      openSetIds,
      priorOn,
      priorPeak,
      showActual,
      track,
      warmupOpen,
    ],
  );
  const recordReady = useRef(false);
  const maxReady = useRef(false);
  const previousMaxIds = useRef("");
  const previousLoad = useRef("");
  const newMax = useMemo(() => {
    const historical = historicalLiftMax(priorE1rm, item.max_weight);
    const byId = new Map<string, number>();
    const loads: string[] = [];
    for (const set of item.sets) {
      const load = visibleWorkLoad(set, drafts[set.id]);
      loads.push(`${set.id}:${load.weight}:${load.reps}:${load.rir}`);
      const estimate = liveSetMaxBadge({
        setType: set.set_type,
        weight: load.weight,
        reps: load.reps,
        rir: load.rir,
        historicalMax: historical,
      });
      if (estimate != null) {
        byId.set(set.id, estimate);
      }
    }
    return {
      byId,
      idsKey: [...byId.keys()].join("\n"),
      loadKey: loads.join("|"),
    };
  }, [drafts, item.max_weight, item.sets, priorE1rm]);

  useEffect(() => {
    if (!recordReady.current) {
      recordReady.current = true;
      return;
    }
    if (display.recordLine) {
      haptic("success");
    }
  }, [display.recordLine]);

  useEffect(() => {
    const ids = newMax.idsKey === "" ? [] : newMax.idsKey.split("\n");
    if (!maxReady.current) {
      maxReady.current = true;
      previousMaxIds.current = newMax.idsKey;
      previousLoad.current = newMax.loadKey;
      return;
    }
    const loadChanged = previousLoad.current !== newMax.loadKey;
    const before = new Set(
      previousMaxIds.current === "" ? [] : previousMaxIds.current.split("\n"),
    );
    previousMaxIds.current = newMax.idsKey;
    previousLoad.current = newMax.loadKey;
    if (!loadChanged) {
      return;
    }
    if (ids.some((id) => !before.has(id))) {
      haptic("tap");
    }
  }, [newMax.idsKey, newMax.loadKey]);

  if (quiet) {
    const name = item.exercise.short_name || item.exercise.name;
    const total = display.work.length;
    const done = display.work.filter((set) => set.is_completed).length;
    const openId = display.work[0]?.id;
    return (
      <div
        className={cn(
          "flex w-full items-center gap-2 px-0.5 py-1.5",
          pairName && "border-l-2 border-l-primary/45",
        )}
      >
        <SortableIndex />
        <button
          type="button"
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-left transition-colors hover:bg-muted/35"
          disabled={disabled || openId == null}
          onClick={() => {
            if (openId) {
              onOpenSets([openId]);
            }
          }}
        >
          {supersetBadge ? (
            <span className="shrink-0 rounded-md bg-primary/14 px-1.5 py-0.5 font-num text-[11px] font-bold text-primary tabular-nums">
              {supersetBadge}
            </span>
          ) : null}
          <span
            className={cn(
              "min-w-0 flex-1 truncate text-[0.9375rem] font-medium",
              done === total && total > 0 && "text-muted-foreground",
            )}
          >
            {name}
          </span>
          {done > 0 ? (
            <span
              className={cn(
                "shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums",
                done === total
                  ? "bg-primary/12 text-primary"
                  : "bg-muted text-muted-foreground",
              )}
              aria-hidden
            >
              {done}/{total} ✓
            </span>
          ) : total > 0 ? (
            <span
              className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums"
              aria-hidden
            >
              {total} подх.
            </span>
          ) : null}
        </button>
      </div>
    );
  }

  return (
    <div
      className={cn(
        compact ? undefined : "border-b border-border/70 last:border-b-0",
        pairName && "border-l-2 border-primary/40",
      )}
    >
      <div
        className={
          compact
            ? diaryCompact
              ? "flex flex-col items-start gap-1 px-0.5 py-1.5"
              : "flex flex-col items-start gap-2.5 px-1 py-3"
            : "flex flex-col items-start gap-2.5 px-5 py-4"
        }
      >
        <SessionExerciseRowHeader
          item={item}
          diaryCompact={diaryCompact}
          disabled={disabled}
          templateId={templateId}
          supersetBadge={supersetBadge}
          paired={paired}
          onPair={onPair}
          onSwap={onSwap}
          onOfferTemplate={onOfferTemplate}
          onRemove={onRemove}
        />
        <SessionExerciseRowMeta
          diaryCompact={diaryCompact}
          focused={display.focused}
          showActual={showActual}
          slotLine={display.slotLine}
          lastTimeLine={display.lastTimeLine}
          recordLine={display.recordLine}
          pairName={pairName}
          targetLine={display.targetLine}
        />
        {display.focused && display.canLogPlan && onLogPlan ? (
          <button
            type="button"
            className="min-h-12 w-full rounded-2xl bg-primary px-4 text-base font-semibold text-primary-foreground shadow-[0_1px_2px_oklch(0.2_0.04_45/18%),inset_0_1px_0_oklch(1_0_0/18%)] transition-[transform,background-color] duration-200 ease-[var(--ease-out-soft)] hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50"
            disabled={disabled}
            onClick={onLogPlan}
          >
            Сделал как в плане
          </button>
        ) : null}
        <SessionExerciseSetSections
          item={item}
          display={display}
          openSetIds={openSetIds}
          warmupOpen={warmupOpen}
          showActual={showActual}
          drafts={drafts}
          disabled={disabled}
          loadHint={display.loadHint}
          onOpenSets={onOpenSets}
          onToggleWarmup={onToggleWarmup}
          onDraft={onDraft}
          onToggleSet={onToggleSet}
          onLogSet={onLogSet}
          onAddSet={onAddSet}
          onDropSet={onDropSet}
          testSetId={testSetId}
          newMaxKgBySetId={newMax.byId}
        />
      </div>
    </div>
  );
}
