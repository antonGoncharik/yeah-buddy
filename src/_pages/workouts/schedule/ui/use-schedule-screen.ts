"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { programApplyConfirmMessage } from "@/entities/share";
import type { WorkoutTemplateDetail } from "@/entities/workout";
import {
  activeWorkoutTemplates,
  inactiveWorkoutTemplates,
  markProgramEditableHintPending,
  type ProgramPresetId,
  programPresetById,
  readTemplates,
} from "@/entities/workout";
import { patchJson, postJson } from "@/shared/api";
import { LOAD_FAILED } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { useConfirm } from "@/shared/ui/confirm-provider";

export function useScheduleScreen() {
  const confirm = useConfirm();
  const [templates, setTemplates] = useState<WorkoutTemplateDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showPrograms, setShowPrograms] = useState(false);

  const active = useMemo(() => activeWorkoutTemplates(templates), [templates]);
  const inactive = useMemo(
    () => inactiveWorkoutTemplates(templates),
    [templates],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/templates");
      if (!response.ok) {
        throw new Error("load failed");
      }

      const data: unknown = await response.json();
      setTemplates(readTemplates(data));
    } catch {
      setError(LOAD_FAILED);
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(next: WorkoutTemplateDetail[]) {
    setSaving(true);
    setError(null);

    try {
      const data = await patchJson("/api/templates", {
        rotation: next.map((template, index) => ({
          id: template.id,
          sort_order: (index + 1) * 10,
          is_active: template.is_active,
        })),
      });
      setTemplates(readTemplates(data));
    } catch (caught) {
      haptic("error");
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setSaving(false);
    }
  }

  function persist(
    nextActive: WorkoutTemplateDetail[],
    nextInactive: WorkoutTemplateDetail[],
  ) {
    const next = [...nextActive, ...nextInactive];
    setTemplates(next);
    void save(next);
  }

  async function applyPreset(presetId: ProgramPresetId) {
    const preset = programPresetById(presetId);
    if (!preset) {
      return;
    }
    const ok = await confirm({
      message: programApplyConfirmMessage(preset),
      confirmLabel: "Поставить",
      cancelLabel: "Оставить",
    });
    if (!ok) {
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const data = await postJson("/api/templates/presets", {
        preset: presetId,
      });
      setTemplates(readTemplates(data));
      markProgramEditableHintPending();
      haptic("success");
    } catch (caught) {
      haptic("error");
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setSaving(false);
    }
  }

  function setInCircle(id: string, inCircle: boolean) {
    if (inCircle) {
      const template = inactive.find((item) => item.id === id);
      if (!template) {
        return;
      }
      persist(
        [...active, { ...template, is_active: true }],
        inactive.filter((item) => item.id !== id),
      );
      return;
    }

    const template = active.find((item) => item.id === id);
    if (!template) {
      return;
    }
    persist(
      active.filter((item) => item.id !== id),
      [{ ...template, is_active: false }, ...inactive],
    );
  }

  return {
    active,
    inactive,
    loading,
    error,
    saving,
    showPrograms,
    setShowPrograms,
    load,
    persist,
    applyPreset,
    setInCircle,
  };
}
