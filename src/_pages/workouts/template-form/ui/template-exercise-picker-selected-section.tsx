"use client";

import { Link2, Unlink2 } from "lucide-react";
import type { CyclePhaseDef, SlotPlan, WorkoutKind } from "@/entities/workout";
import {
  exerciseKind,
  exerciseShortLabel,
  pairsFromSupersetGroups,
  slotPlanSummary,
  supersetBadges,
} from "@/entities/workout";
import { cn } from "@/shared/lib/core";
import { RemoveRowButton } from "@/shared/ui/remove-row-button";
import { SectionHeading } from "@/shared/ui/section-heading";
import { SortableList } from "@/shared/ui/sortable-list";
import { SlotPlanEditor } from "./slot-plan-editor";
import type { TemplateFormSlot } from "./use-template-form";

export function TemplateExercisePickerSelectedSection({
  kind,
  selected,
  cycle,
  openId,
  onOpenIdChange,
  onReorder,
  onToggle,
  onToggleSuperset,
  onPlanChange,
}: {
  kind: WorkoutKind;
  selected: TemplateFormSlot[];
  cycle: CyclePhaseDef[];
  openId: string | null;
  onOpenIdChange: (id: string | null) => void;
  onReorder: (next: TemplateFormSlot[]) => void;
  onToggle: (id: string) => void;
  onToggleSuperset: (exerciseId: string) => void;
  onPlanChange: (exerciseId: string, plan: SlotPlan | null) => void;
}) {
  const rows = selected.map((slot) => ({ id: slot.exercise.id, ...slot }));
  const pairs = pairsFromSupersetGroups(rows);
  const badges = supersetBadges(rows, pairs);

  return (
    <section className="flex flex-col gap-2">
      <SectionHeading
        title="Упражнения"
        hint={
          selected.length > 1
            ? "Потяни за номер — порядок в зале. Скрепка — суперсет A1/A2."
            : undefined
        }
      />
      {selected.length === 0 ? (
        <p className="card-surface px-5 py-4 text-base text-muted-foreground">
          Пока пусто. Добавь из списка ниже.
        </p>
      ) : (
        <div className="card-surface px-3 py-1">
          <SortableList
            items={rows}
            disabled={openId != null}
            onReorder={(next) =>
              onReorder(
                next.map(({ exercise, plan, superset_group }) => ({
                  exercise,
                  plan,
                  superset_group,
                })),
              )
            }
            renderItem={(row) => {
              const open = openId === row.id;
              const summary = slotPlanSummary(row.plan, cycle);
              const index = rows.findIndex((item) => item.id === row.id);
              const badge = badges[row.id] ?? null;
              const isPaired = Boolean(pairs[row.id]);
              const canPairNext = index < rows.length - 1;
              return (
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <button
                    type="button"
                    aria-expanded={open}
                    className={cn(
                      "min-w-0 flex-1 rounded-lg px-1 py-1 text-left",
                      open && "text-primary",
                    )}
                    onClick={() => onOpenIdChange(open ? null : row.id)}
                  >
                    <div className="flex items-center gap-1.5">
                      {badge ? (
                        <span className="shrink-0 rounded-md bg-primary/14 px-1.5 py-0.5 font-num text-[11px] font-bold text-primary tabular-nums">
                          {badge}
                        </span>
                      ) : null}
                      <p className="truncate text-base font-medium leading-snug">
                        {exerciseShortLabel(
                          row.exercise.short_name,
                          row.exercise.name,
                        )}
                      </p>
                    </div>
                    <p className="mt-0.5 truncate text-sm leading-snug text-muted-foreground">
                      {summary ?? "как в плане"}
                    </p>
                  </button>
                  {isPaired || canPairNext ? (
                    <button
                      type="button"
                      onClick={() => onToggleSuperset(row.id)}
                      aria-label={
                        isPaired
                          ? "Разъединить суперсет"
                          : "Сцепить в суперсет со следующим"
                      }
                      className={cn(
                        "inline-flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors",
                        isPaired
                          ? "bg-primary/12 text-primary hover:bg-primary/18"
                          : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                      )}
                    >
                      {isPaired ? (
                        <Unlink2 className="size-4" aria-hidden />
                      ) : (
                        <Link2 className="size-4" aria-hidden />
                      )}
                    </button>
                  ) : null}
                  <RemoveRowButton onClick={() => onToggle(row.id)} />
                </div>
              );
            }}
            renderAfter={(row) =>
              openId === row.id ? (
                <SlotPlanEditor
                  kind={exerciseKind(row.exercise.workout_type, kind)}
                  exercise={row.exercise}
                  plan={row.plan}
                  cycle={cycle}
                  onChange={(plan) => onPlanChange(row.id, plan)}
                />
              ) : null
            }
          />
        </div>
      )}
    </section>
  );
}
