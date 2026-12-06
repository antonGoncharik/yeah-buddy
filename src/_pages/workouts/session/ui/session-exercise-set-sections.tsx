"use client";

import { ChevronDown, Flame } from "lucide-react";
import { useState } from "react";
import type { SessionExerciseDetail, WorkoutSet } from "@/entities/workout";
import {
  buildQuickWarmupRamp,
  draftChanged,
  draftFromSet,
  inferWarmupPreset,
  parseDecimal,
  type SetDraft,
  warmupSummary,
} from "@/entities/workout";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { SmoothCollapse } from "@/shared/ui/smooth-collapse";
import { BarSleevePreview } from "./bar-sleeve-preview";
import { SessionSetButtons } from "./session-set-buttons";
import { SessionSetDoneButton } from "./session-set-done-button";
import { SessionSetEditor } from "./session-set-editor";

export function SessionExerciseSetSections({
  item,
  display,
  openSetIds,
  warmupOpen,
  showActual,
  drafts,
  disabled,
  loadHint,
  onOpenSets,
  onToggleWarmup,
  onDraft,
  onToggleSet,
  onLogSet,
  onAddSet,
  onDropSet,
  testSetId = null,
  newMaxKgBySetId,
}: {
  item: SessionExerciseDetail;
  display: {
    warmup: WorkoutSet[];
    work: WorkoutSet[];
    dropSetId: string | null;
    leadSet: WorkoutSet | null;
    openSets: WorkoutSet[];
    focused: boolean;
  };
  openSetIds: string[];
  warmupOpen: boolean;
  showActual: boolean;
  drafts: Record<string, SetDraft>;
  disabled: boolean;
  loadHint: string | null;
  onOpenSets: (ids: string[]) => void;
  onToggleWarmup: () => void;
  onDraft: (setId: string, patch: Partial<SetDraft>) => void;
  onToggleSet?: (set: WorkoutSet) => void;
  onLogSet?: (set: WorkoutSet, draft: SetDraft) => void;
  onAddSet?: () => void;
  onDropSet?: (setId: string) => void;
  testSetId?: string | null;
  newMaxKgBySetId?: ReadonlyMap<string, number>;
}) {
  const { warmup, work, dropSetId, leadSet, openSets, focused } = display;
  const [doneQuickSteps, setDoneQuickSteps] = useState<Record<number, boolean>>(
    {},
  );

  const isBarbellLike =
    inferWarmupPreset(item.exercise.formula_preset, item.exercise.name) ===
    "barbell";
  const firstWorkSet = work[0] ?? null;
  const firstWorkWeight = firstWorkSet
    ? ((drafts[firstWorkSet.id]?.weight
        ? parseDecimal(drafts[firstWorkSet.id].weight)
        : null) ?? firstWorkSet.planned_weight)
    : null;
  const quickWarmupSteps =
    warmup.length === 0 && !disabled
      ? buildQuickWarmupRamp({
          workingWeight: firstWorkWeight,
          weightStep: item.exercise.weight_step,
          preset: item.exercise.formula_preset,
          exerciseName: item.exercise.name,
        })
      : [];

  function renderEditor(set: WorkoutSet) {
    if (!leadSet || set.id !== leadSet.id) {
      return null;
    }
    const list = set.set_type === "warmup" ? warmup : work;
    const index = list.findIndex((row) => row.id === set.id);
    const previous = index > 0 ? list[index - 1] : null;
    const previousKg = previous
      ? previous.is_completed && previous.actual_weight != null
        ? previous.actual_weight
        : previous.planned_weight
      : null;
    return (
      <SessionSetEditor
        set={set}
        previousKg={set.set_type === "work" ? previousKg : null}
        draft={drafts[set.id] ?? draftFromSet(set)}
        disabled={disabled}
        groupCount={openSets.length}
        weightStep={item.exercise.weight_step}
        onDraft={(patch) => onDraft(set.id, patch)}
        onLog={
          onLogSet &&
          !disabled &&
          (!set.is_completed ||
            draftChanged(set, drafts[set.id] ?? draftFromSet(set)))
            ? (next) => {
                onLogSet(set, next);
              }
            : undefined
        }
      />
    );
  }

  const warmupDoneCount = warmup.filter((set) => set.is_completed).length;

  return (
    <>
      {warmup.length > 0 ? (
        <div className="flex w-full flex-col items-start gap-1.5">
          <button
            type="button"
            aria-expanded={warmupOpen}
            onClick={() => {
              haptic("tick");
              onToggleWarmup();
            }}
            className="surface-inset inline-flex min-h-9 items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <Flame className="size-3.5 shrink-0 text-primary/80" aria-hidden />
            <span className="truncate">
              Разминка · {warmupSummary(warmup, drafts, showActual)}
            </span>
            {warmupDoneCount > 0 ? (
              <span className="font-num rounded-full bg-primary/12 px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                {warmupDoneCount}/{warmup.length}
              </span>
            ) : null}
            <ChevronDown
              className={cn(
                "size-3.5 shrink-0 transition-transform duration-200",
                warmupOpen && "rotate-180",
              )}
              aria-hidden
            />
          </button>
          <SmoothCollapse open={warmupOpen}>
            <div className="w-full pt-0.5">
              <SessionSetButtons
                sets={warmup}
                drafts={drafts}
                showActual={showActual}
                disabled={disabled}
                tone="warmup"
                showBarbellPlates={isBarbellLike}
                openIds={openSetIds}
                newMaxKgBySetId={newMaxKgBySetId}
                onPick={onOpenSets}
                onToggleDone={onToggleSet}
                renderAfter={renderEditor}
              />
            </div>
          </SmoothCollapse>
        </div>
      ) : quickWarmupSteps.length > 0 ? (
        <div className="flex w-full flex-col items-start gap-1.5">
          <button
            type="button"
            aria-expanded={warmupOpen}
            onClick={() => {
              haptic("tick");
              onToggleWarmup();
            }}
            className="surface-inset inline-flex min-h-9 items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <Flame className="size-3.5 shrink-0 text-primary/80" aria-hidden />
            <span className="truncate">
              Разминка · {quickWarmupSteps.map((s) => s.label).join(", ")}
            </span>
            <ChevronDown
              className={cn(
                "size-3.5 shrink-0 transition-transform duration-200",
                warmupOpen && "rotate-180",
              )}
              aria-hidden
            />
          </button>
          <SmoothCollapse open={warmupOpen}>
            <ol className="surface-inset flex w-full flex-col gap-1 px-2.5 py-2">
              {quickWarmupSteps.map((step) => {
                const done = doneQuickSteps[step.index] === true;
                return (
                  <li
                    key={step.index}
                    className="flex min-h-10 items-center gap-2"
                  >
                    <SessionSetDoneButton
                      done={done}
                      label={
                        done
                          ? `Разминочный подход ${step.index} сделан`
                          : `Отметить разминочный подход ${step.index}`
                      }
                      onClick={() => {
                        haptic("tick");
                        setDoneQuickSteps((prev) => ({
                          ...prev,
                          [step.index]: !prev[step.index],
                        }));
                      }}
                    />
                    <span className="font-num w-4 shrink-0 text-xs text-muted-foreground">
                      {step.index}
                    </span>
                    <span
                      className={cn(
                        "font-num text-base font-medium",
                        done
                          ? "text-muted-foreground/65 line-through"
                          : "text-foreground/90",
                      )}
                    >
                      {step.label}
                    </span>
                    {step.platesText ? (
                      <span className="font-num hidden truncate text-xs text-muted-foreground sm:inline">
                        {step.platesText}
                      </span>
                    ) : null}
                    {step.sidePlates && step.sidePlates.length > 0 ? (
                      <BarSleevePreview
                        plates={step.sidePlates}
                        className="ml-auto h-5 w-auto shrink-0 text-foreground/80"
                      />
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </SmoothCollapse>
        </div>
      ) : null}
      {work.length > 0 ? (
        <div className="flex w-full flex-col items-start gap-1.5">
          {loadHint && focused ? (
            <p className="text-xs leading-snug text-muted-foreground">
              {loadHint}
            </p>
          ) : null}
          <SessionSetButtons
            sets={work}
            drafts={drafts}
            showActual={showActual}
            disabled={disabled}
            tone="work"
            openIds={openSetIds}
            testSetId={testSetId}
            newMaxKgBySetId={newMaxKgBySetId}
            onPick={onOpenSets}
            onToggleDone={onToggleSet}
            renderAfter={renderEditor}
          />
          {focused && (onAddSet || (onDropSet && dropSetId)) ? (
            <div className="mt-1 flex w-full flex-wrap gap-2">
              {onAddSet && work.length > 0 ? (
                <button
                  type="button"
                  className="min-h-11 rounded-lg px-3 text-base font-medium text-muted-foreground disabled:opacity-50"
                  disabled={disabled}
                  onClick={onAddSet}
                >
                  + Подход
                </button>
              ) : null}
              {onDropSet && dropSetId ? (
                <button
                  type="button"
                  className="min-h-11 rounded-lg px-3 text-base font-medium text-muted-foreground disabled:opacity-50"
                  disabled={disabled}
                  onClick={() => onDropSet(dropSetId)}
                >
                  Убрать подход
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
