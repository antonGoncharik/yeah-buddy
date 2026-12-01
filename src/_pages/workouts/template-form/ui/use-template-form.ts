"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type {
  CyclePhaseDef,
  ExerciseWithMax,
  SlotPlan,
  TemplateSlot,
  WorkoutKind,
  WorkoutTemplateDetail,
} from "@/entities/workout";
import {
  readExercises as hubReadExercises,
  normalizeSlotPlan,
  parseTemplateDetail,
  readWorkoutSettingsPayload,
  sanitizeTemplateSlotSupersets,
  toggleTemplateSlotSuperset,
} from "@/entities/workout";
import { isRecord, patchJson, postJson } from "@/shared/api";
import {
  CHECK_FIELDS,
  LOAD_FAILED,
  WORKOUT_NOT_FOUND,
} from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";

export interface TemplateFormSlot {
  exercise: ExerciseWithMax;
  plan: SlotPlan | null;
  superset_group: number | null;
}

export function useTemplateForm({ templateId }: { templateId?: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<WorkoutKind>("dynamic");
  const [isActive, setIsActive] = useState(true);
  const [slots, setSlots] = useState<TemplateSlot[]>([]);
  const [catalog, setCatalog] = useState<ExerciseWithMax[]>([]);
  const [cycle, setCycle] = useState<CyclePhaseDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const exercisesResponse = await fetch("/api/exercises?filter=all");
        if (!exercisesResponse.ok) {
          throw new Error("load failed");
        }
        const exercisesData: unknown = await exercisesResponse.json();
        const list = hubReadExercises(exercisesData);
        if (!cancelled) {
          setCatalog(list);
        }

        // Этапы цикла — только чтобы показать схему по этапам. Без них
        // редактор слота выглядит как раньше.
        void loadCycle().then((next) => {
          if (!cancelled) {
            setCycle(next);
          }
        });

        if (!templateId) {
          return;
        }

        const response = await fetch(`/api/templates/${templateId}`);
        if (response.status === 404) {
          if (!cancelled) {
            setError(WORKOUT_NOT_FOUND);
          }
          return;
        }
        if (!response.ok) {
          throw new Error("load failed");
        }

        const data: unknown = await response.json();
        const template = readTemplate(data);
        if (!template || cancelled) {
          return;
        }

        setName(template.name);
        setKind(template.kind);
        setIsActive(template.is_active);
        setSlots(sanitizeTemplateSlotSupersets(template.slots));
      } catch {
        if (!cancelled) {
          setError(LOAD_FAILED);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [templateId]);

  function toggleExercise(id: string) {
    setSlots((current) =>
      sanitizeTemplateSlotSupersets(
        current.some((slot) => slot.exercise_id === id)
          ? current.filter((slot) => slot.exercise_id !== id)
          : [...current, { exercise_id: id, plan: null, superset_group: null }],
      ),
    );
  }

  function reorder(exerciseIds: string[]) {
    setSlots((current) =>
      sanitizeTemplateSlotSupersets(
        exerciseIds.flatMap((id) => {
          const slot = current.find((item) => item.exercise_id === id);
          return slot ? [slot] : [];
        }),
      ),
    );
  }

  function toggleSuperset(exerciseId: string) {
    haptic("tap");
    setSlots((current) => toggleTemplateSlotSuperset(current, exerciseId));
  }

  function setSlotPlan(exerciseId: string, plan: SlotPlan | null) {
    setSlots((current) =>
      current.map((slot) =>
        slot.exercise_id === exerciseId ? { ...slot, plan } : slot,
      ),
    );
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(CHECK_FIELDS);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const cleanedSlots = sanitizeTemplateSlotSupersets(slots);
      const payload = {
        name: trimmed,
        kind,
        is_active: isActive,
        slots: cleanedSlots.map((slot) => ({
          exercise_id: slot.exercise_id,
          plan: normalizeSlotPlan(slot.plan),
          superset_group: slot.superset_group ?? null,
        })),
      };
      if (templateId) {
        await patchJson(`/api/templates/${templateId}`, payload);
      } else {
        await postJson("/api/templates", payload);
      }

      router.push("/workouts/schedule");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setSaving(false);
    }
  }

  const selected = slots.flatMap<TemplateFormSlot>((slot) => {
    const exercise = catalog.find((item) => item.id === slot.exercise_id);
    return exercise
      ? [
          {
            exercise,
            plan: slot.plan,
            superset_group: slot.superset_group ?? null,
          },
        ]
      : [];
  });
  const selectedIds = new Set(slots.map((slot) => slot.exercise_id));
  const available = catalog.filter((exercise) => !selectedIds.has(exercise.id));

  return {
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
  };
}

function readTemplate(data: unknown): WorkoutTemplateDetail | null {
  return parseTemplateDetail(isRecord(data) ? data.template : null);
}

async function loadCycle(): Promise<CyclePhaseDef[]> {
  try {
    const response = await fetch("/api/workout-settings");
    if (!response.ok) {
      return [];
    }
    const data: unknown = await response.json();
    return readWorkoutSettingsPayload(data)?.formulas.cycle ?? [];
  } catch {
    return [];
  }
}
