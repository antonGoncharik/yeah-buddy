"use client";

import type { WorkoutKind } from "@/entities/workout";
import { WORKOUT_KIND_LABELS } from "@/entities/workout";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { ScreenLoading } from "@/shared/ui/screen-status";
import { Segmented } from "@/shared/ui/segmented";
import { StickyActions } from "@/shared/ui/sticky-actions";
import { TemplateExercisePicker } from "./template-exercise-picker";
import { useTemplateForm } from "./use-template-form";

const KIND_OPTIONS: Array<{ id: WorkoutKind; label: string }> = [
  { id: "dynamic", label: WORKOUT_KIND_LABELS.dynamic },
  { id: "static", label: WORKOUT_KIND_LABELS.static },
];

export function TemplateForm({ templateId }: { templateId?: string }) {
  const {
    name,
    setName,
    kind,
    setKind,
    isActive,
    setIsActive,
    loading,
    saving,
    error,
    selected,
    available,
    cycle,
    toggleExercise,
    reorder,
    toggleSuperset,
    setSlotPlan,
    onSubmit,
  } = useTemplateForm({ templateId });

  return (
    <form className="flex flex-col gap-5 pb-24" onSubmit={onSubmit}>
      {loading ? (
        <ScreenLoading />
      ) : (
        <>
          <Field label="Название">
            <Input
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-12 text-base"
            />
          </Field>

          <Field label="Программа">
            <Segmented
              value={isActive ? "on" : "off"}
              options={[
                { id: "on", label: "В программе" },
                { id: "off", label: "Отложить" },
              ]}
              onChange={(id) => setIsActive(id === "on")}
            />
          </Field>

          <Field label="Тип">
            <Segmented value={kind} options={KIND_OPTIONS} onChange={setKind} />
            <p className="text-sm leading-snug text-muted-foreground">
              Упражнение со статикой всегда на секунды, обычное — на повторы.
              Тип дня решает только для упражнений «Оба».
            </p>
          </Field>

          <TemplateExercisePicker
            kind={kind}
            selected={selected}
            available={available}
            cycle={cycle}
            onReorder={(next) => reorder(next.map((slot) => slot.exercise.id))}
            onToggle={toggleExercise}
            onToggleSuperset={toggleSuperset}
            onPlanChange={setSlotPlan}
          />

          {error ? (
            <p className="text-base leading-snug text-destructive">{error}</p>
          ) : null}

          <StickyActions>
            <Button type="submit" className="h-14 text-lg" disabled={saving}>
              {saving ? "Сохранение…" : "Сохранить"}
            </Button>
          </StickyActions>
        </>
      )}
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label className="text-base">{label}</Label>
      {children}
    </div>
  );
}
