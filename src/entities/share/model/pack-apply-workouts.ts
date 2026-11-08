import type { TemplateSlot } from "@/entities/workout/@x/share";
import {
  clearSkipTemplateIds,
  createTemplate,
  ensureNamedExercise,
  listTemplates,
  saveRotation,
  saveWorkoutSettings,
  updateTemplate,
} from "@/entities/workout/@x/share/index.server";

import { PACK_EMPTY_WORKOUTS } from "@/shared/lib/core";
import { PackEmptyError, type WorkoutsPackPayload } from "./payload";

export async function applyWorkoutsPack(
  userId: string,
  payload: WorkoutsPackPayload,
): Promise<void> {
  const byName = new Map<string, string>();
  for (const exercise of payload.exercises) {
    const ensured = await ensureNamedExercise(userId, exercise);
    byName.set(exercise.name, ensured.id);
  }

  const existing = await listTemplates(userId);
  const byTemplateName = new Map(
    existing.map((template) => [template.name, template] as const),
  );
  const activeIds: string[] = [];

  for (const day of payload.templates) {
    const slots = day.exercises.flatMap<TemplateSlot>((name, index) => {
      const id = byName.get(name);
      return id ? [{ exercise_id: id, plan: day.plans?.[index] ?? null }] : [];
    });
    if (slots.length === 0) {
      continue;
    }

    const current = byTemplateName.get(day.name);
    if (current) {
      await updateTemplate(userId, current.id, {
        name: day.name,
        kind: day.kind,
        is_active: true,
        slots,
      });
      activeIds.push(current.id);
      continue;
    }

    const created = await createTemplate(userId, {
      name: day.name,
      kind: day.kind,
      is_active: true,
      slots,
    });
    activeIds.push(created.id);
  }

  if (activeIds.length === 0) {
    throw new PackEmptyError(PACK_EMPTY_WORKOUTS);
  }

  const all = await listTemplates(userId);
  await saveRotation(userId, {
    rotation: all.map((template, index) => ({
      id: template.id,
      sort_order: activeIds.includes(template.id)
        ? (activeIds.indexOf(template.id) + 1) * 10
        : 1000 + index,
      is_active: activeIds.includes(template.id),
    })),
  });

  await saveWorkoutSettings(userId, {
    max_increase_percent: payload.max_increase_percent,
    formulas: payload.formulas,
  });
  await clearSkipTemplateIds(userId);
}
