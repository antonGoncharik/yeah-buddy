"use client";

import type {
  CyclePhaseDef,
  ExerciseWithMax,
  SlotPlan,
  WorkoutKind,
} from "@/entities/workout";
import { TemplateExercisePickerAddSection } from "./template-exercise-picker-add-section";
import { TemplateExercisePickerSelectedSection } from "./template-exercise-picker-selected-section";
import { useTemplateExercisePicker } from "./use-template-exercise-picker";
import type { TemplateFormSlot } from "./use-template-form";

export function TemplateExercisePicker({
  kind,
  selected,
  available,
  cycle,
  onReorder,
  onToggle,
  onToggleSuperset,
  onPlanChange,
}: {
  kind: WorkoutKind;
  selected: TemplateFormSlot[];
  available: ExerciseWithMax[];
  cycle: CyclePhaseDef[];
  onReorder: (next: TemplateFormSlot[]) => void;
  onToggle: (id: string) => void;
  onToggleSuperset: (exerciseId: string) => void;
  onPlanChange: (exerciseId: string, plan: SlotPlan | null) => void;
}) {
  const { query, setQuery, openId, setOpenId, needle, ordered, showSearch } =
    useTemplateExercisePicker(available);

  return (
    <>
      <TemplateExercisePickerSelectedSection
        kind={kind}
        selected={selected}
        cycle={cycle}
        openId={openId}
        onOpenIdChange={setOpenId}
        onReorder={onReorder}
        onToggle={onToggle}
        onToggleSuperset={onToggleSuperset}
        onPlanChange={onPlanChange}
      />
      <TemplateExercisePickerAddSection
        availableCount={available.length}
        showSearch={showSearch}
        query={query}
        onQueryChange={setQuery}
        needle={needle}
        ordered={ordered}
        onToggle={onToggle}
      />
    </>
  );
}
