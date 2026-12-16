"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  calendarToday,
  forgetOpenDayGoalCache,
  readDay,
  readLastBodyWeight,
} from "@/entities/day";
import type { OnboardingGoal, OnboardingSex } from "@/entities/nutrition";
import type {
  UserActivityLevel,
  UserGoalPace,
  UserTrainingAge,
} from "@/entities/user";
import {
  kcalFromFields,
  type MacroFieldKey,
  readSettings,
  type SettingsFormState,
  toFormState,
  toPayload,
  withRecountedProtein,
} from "@/entities/user";
import { cachedGet, mutateJson, patchJson, writeJson } from "@/shared/api";
import { CHECK_FIELDS, LOAD_FAILED, useFirstLoad } from "@/shared/lib/core";
import { patchSettingsField } from "./settings-optimistic-patch";

export function useSettingsScreen() {
  const [form, setForm] = useState<SettingsFormState | null>(null);
  const [bodyWeight, setBodyWeight] = useState<number | null>(null);
  const { loading, begin, done } = useFirstLoad();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showGoals, setShowGoals] = useState(false);
  const editGen = useRef(0);

  function touchForm() {
    editGen.current += 1;
  }

  const loadWeight = useCallback(async () => {
    try {
      const data = await mutateJson(`/api/days?date=${calendarToday()}`);
      const day = readDay(data);
      const weight = day?.body_weight ?? readLastBodyWeight(data);
      setBodyWeight(weight != null && weight > 0 ? weight : null);
    } catch {
      setBodyWeight(null);
    }
  }, []);

  const load = useCallback(async () => {
    const gen = editGen.current;
    begin();
    setError(null);
    setSaved(false);

    try {
      await cachedGet(
        "/api/settings",
        (data) => {
          if (editGen.current !== gen) {
            return true;
          }
          const settings = readSettings(data);
          if (!settings) {
            return false;
          }
          setForm(toFormState(settings));
          return true;
        },
        () => done(true),
      );
      void loadWeight();
      done(true);
    } catch {
      setError(LOAD_FAILED);
      setForm(null);
      done(false);
    }
  }, [begin, done, loadWeight]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (showGoals) {
      void loadWeight();
    }
  }, [showGoals, loadWeight]);

  const restKcal = useMemo(
    () => kcalFromFields(form?.rest_protein, form?.rest_fat, form?.rest_carbs),
    [form?.rest_carbs, form?.rest_fat, form?.rest_protein],
  );
  const trainingKcal = useMemo(
    () =>
      kcalFromFields(
        form?.training_protein,
        form?.training_fat,
        form?.training_carbs,
      ),
    [form?.training_carbs, form?.training_fat, form?.training_protein],
  );

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    touchForm();
    if (!form) {
      return;
    }

    const payload = toPayload(form);
    if (!payload) {
      setError(CHECK_FIELDS);
      setSaved(false);
      return;
    }

    setError(null);
    setSaved(false);
    setSaving(true);

    try {
      const data = await patchJson("/api/settings", payload);
      const settings = readSettings(data);
      if (settings) {
        setForm(toFormState(settings));
        writeJson("/api/settings", data);
      }
      forgetOpenDayGoalCache(calendarToday());
      setSaved(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setSaving(false);
    }
  }

  function updateField(key: MacroFieldKey, value: string) {
    touchForm();
    setSaved(false);
    setForm((current) => (current ? { ...current, [key]: value } : current));
  }

  function updateSex(value: OnboardingSex) {
    touchForm();
    setSaved(false);
    setError(null);
    setForm((current) => {
      if (!current) {
        return current;
      }
      const next = { ...current, sex: value };
      if (bodyWeight == null) {
        return next;
      }
      return withRecountedProtein(next, bodyWeight) ?? next;
    });
  }

  function updateGoal(value: OnboardingGoal) {
    touchForm();
    setSaved(false);
    setError(null);
    setForm((current) => {
      if (!current) {
        return current;
      }
      const next = {
        ...current,
        goal: value,
        goal_pace: value === "keep" ? null : (current.goal_pace ?? "normal"),
      };
      if (bodyWeight == null) {
        return next;
      }
      return withRecountedProtein(next, bodyWeight) ?? next;
    });
  }

  function updateTrainingAge(value: UserTrainingAge) {
    touchForm();
    setSaved(false);
    setError(null);
    setForm((current) =>
      current ? { ...current, training_age: value } : current,
    );
  }

  function updateActivity(value: UserActivityLevel) {
    touchForm();
    setSaved(false);
    setError(null);
    setForm((current) =>
      current ? { ...current, activity_level: value } : current,
    );
  }

  function updateGoalPace(value: UserGoalPace | null) {
    touchForm();
    setSaved(false);
    setError(null);
    setForm((current) =>
      current ? { ...current, goal_pace: value } : current,
    );
  }

  function onRecount() {
    touchForm();
    setSaved(false);
    setError(null);
    setForm((current) => {
      if (!current || bodyWeight == null) {
        return current;
      }
      return withRecountedProtein(current, bodyWeight) ?? current;
    });
  }

  async function setReminders(enabled: boolean) {
    touchForm();
    if (!form) {
      return;
    }
    await patchSettingsField({
      form,
      key: "reminders_enabled",
      value: enabled,
      setForm,
      setError,
    });
  }

  async function setGymEnabled(enabled: boolean) {
    touchForm();
    if (!form) {
      return;
    }
    await patchSettingsField({
      form,
      key: "gym_enabled",
      value: enabled,
      setForm,
      setError,
    });
  }

  async function setNoticeFlag(
    key:
      | "weekly_digest_enabled"
      | "monthly_report_enabled"
      | "pr_push_enabled"
      | "weigh_in_enabled"
      | "streak_reminder_enabled"
      | "morning_session_enabled"
      | "gym_nudge_enabled",
    enabled: boolean,
  ) {
    touchForm();
    if (!form) {
      return;
    }
    await patchSettingsField({
      form,
      key,
      value: enabled,
      setForm,
      setError,
    });
  }

  async function setQuietHours(from: number | null, to: number | null) {
    touchForm();
    if (!form) {
      return;
    }
    const previous = { from: form.quiet_from, to: form.quiet_to };
    setForm({ ...form, quiet_from: from, quiet_to: to });
    setError(null);
    try {
      const data = await patchJson("/api/settings", {
        quiet_from: from,
        quiet_to: to,
      });
      const settings = readSettings(data);
      if (settings) {
        setForm((current) =>
          current
            ? {
                ...current,
                quiet_from: settings.quiet_from,
                quiet_to: settings.quiet_to,
              }
            : current,
        );
        writeJson("/api/settings", data);
      }
    } catch (caught) {
      setForm((current) =>
        current
          ? { ...current, quiet_from: previous.from, quiet_to: previous.to }
          : current,
      );
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    }
  }

  async function setReminderHour(hour: number) {
    touchForm();
    if (!form) {
      return;
    }
    await patchSettingsField({
      form,
      key: "reminder_hour",
      value: hour,
      setForm,
      setError,
    });
  }

  async function setTimezone(timezone: string) {
    touchForm();
    if (!form) {
      return;
    }
    await patchSettingsField({
      form,
      key: "timezone",
      value: timezone,
      setForm,
      setError,
    });
  }

  return {
    form,
    bodyWeight,
    loading,
    error,
    saved,
    saving,
    showGoals,
    setShowGoals,
    restKcal,
    trainingKcal,
    load,
    onSubmit,
    updateField,
    updateSex,
    updateGoal,
    updateTrainingAge,
    updateActivity,
    updateGoalPace,
    onRecount,
    setReminders,
    setGymEnabled,
    setTimezone,
    setReminderHour,
    setNoticeFlag,
    setQuietHours,
  };
}
