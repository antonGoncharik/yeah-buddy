import { getTemplate, updateTemplate } from "./template-store";
import type { SlotSetGroup, TemplateSlot } from "./types/plan";

export type SlotWorkChange = {
  exerciseName: string;
  templateName: string;
  previousSets: number;
  previousReps: number;
  unchanged: boolean;
  slots: TemplateSlot[];
};

function simpleGroup(slot: TemplateSlot | undefined): SlotSetGroup | null {
  const groups = slot?.plan?.groups;
  if (groups?.length !== 1) {
    return null;
  }
  const group = groups[0];
  if (!group || group.reps == null || group.seconds != null) {
    return null;
  }
  const phases = slot?.plan?.phases;
  if (phases && Object.keys(phases).length > 0) {
    return null;
  }
  return group;
}

/** Sets and reps when the slot is one plain rep group, with no phase table. */
export function readSlotWork(
  slot: TemplateSlot | undefined,
): { sets: number; reps: number } | null {
  const group = simpleGroup(slot);
  if (!group || group.reps == null) {
    return null;
  }
  return { sets: group.sets, reps: group.reps };
}

type SlotWorkTemplate = {
  name: string;
  exercises: ReadonlyArray<{ id: string; name: string }>;
  slots: readonly TemplateSlot[];
};

export function replaceSlotWork(
  template: SlotWorkTemplate,
  exerciseId: string,
  sets: number,
  reps: number,
): SlotWorkChange | null {
  const exercise = template.exercises.find((item) => item.id === exerciseId);
  const slot = template.slots.find((item) => item.exercise_id === exerciseId);
  const group = simpleGroup(slot);
  if (!exercise || !slot || !group || group.reps == null || !slot.plan) {
    return null;
  }

  const repsTo =
    group.reps_to != null && group.reps_to > reps ? group.reps_to : null;
  const unchanged = group.sets === sets && group.reps === reps;
  const nextSlot: TemplateSlot = {
    ...slot,
    plan: {
      ...slot.plan,
      groups: [{ ...group, sets, reps, reps_to: repsTo }],
    },
  };

  return {
    exerciseName: exercise.name,
    templateName: template.name,
    previousSets: group.sets,
    previousReps: group.reps,
    unchanged,
    slots: template.slots.map((item) =>
      item.exercise_id === exerciseId ? nextSlot : item,
    ),
  };
}

export async function saveTemplateSlotWork(
  userId: string,
  templateId: string,
  exerciseId: string,
  sets: number,
  reps: number,
): Promise<SlotWorkChange | null> {
  const current = await getTemplate(userId, templateId);
  if (!current) {
    return null;
  }
  const next = replaceSlotWork(current, exerciseId, sets, reps);
  if (!next || next.unchanged) {
    return next;
  }
  const saved = await updateTemplate(userId, templateId, {
    name: current.name,
    kind: current.kind,
    is_active: current.is_active,
    slots: next.slots,
  });
  return saved ? next : null;
}
