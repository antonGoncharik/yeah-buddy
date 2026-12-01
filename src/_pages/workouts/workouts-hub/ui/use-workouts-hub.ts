"use client";

import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { useEffect, useState } from "react";
import {
  hubSessionActionLabel,
  phaseEndHint,
  templateCanPlan,
} from "@/entities/workout";
import { useDayMood } from "@/shared/ui/day-mood";
import { useHubQueueOptimistic } from "./use-hub-queue-optimistic";
import {
  type HubCreateTarget,
  useHubSessionActions,
} from "./use-hub-session-actions";
import { useHubSessionPayload } from "./use-hub-session-payload";
import { useWorkoutsHubCatalog } from "./use-workouts-hub-catalog";

export type WorkoutsHubModel = ReturnType<typeof useWorkoutsHub>;

export function useWorkoutsHub() {
  const date = format(new Date(), "yyyy-MM-dd");
  const { setMood } = useDayMood();
  const [creating, setCreating] = useState<HubCreateTarget | null>(null);
  const [skipping, setSkipping] = useState(false);

  const { hub, setHub, sessionUrl, applySessionPayload, refreshSessions } =
    useHubSessionPayload(date);

  const catalog = useWorkoutsHubCatalog({
    sessionUrl,
    applySessionPayload,
  });

  const { applySkipOptimistic, applyUnskipOptimistic } = useHubQueueOptimistic(
    date,
    catalog.activeTemplates,
    setHub,
  );

  useEffect(() => {
    if (catalog.loading) {
      return;
    }
    setMood(
      catalog.macro?.phase?.phase_type === "deload" ? "deload" : "training",
    );
    return () => setMood(null);
  }, [catalog.loading, catalog.macro?.phase?.phase_type, setMood]);

  const {
    session,
    sessionTemplate,
    nextTemplate,
    followingTemplate,
    unfinished,
    recent,
    phaseCircle,
    canUnskip,
    canBackfillYesterday,
    trainingWeekdays,
    scheduleDays,
  } = hub;

  const { createOnDate, unskipLast, skipNext } = useHubSessionActions({
    date,
    templates: catalog.templates,
    session,
    nextTemplate,
    load: catalog.load,
    refreshSessions,
    applySkipOptimistic,
    applyUnskipOptimistic,
    setCreating,
    setSkipping,
    setError: catalog.setError,
  });

  const todayLabel = format(new Date(), "d MMMM", { locale: ru });

  return {
    date,
    todayLabel,
    loading: catalog.loading,
    error: catalog.error,
    load: catalog.load,
    exercises: catalog.exercises,
    activeTemplates: catalog.activeTemplates,
    macro: catalog.macro,
    session,
    sessionTemplate,
    nextTemplate,
    followingTemplate,
    unfinished,
    recent,
    phaseCircle,
    canUnskip,
    canBackfillYesterday,
    trainingWeekdays,
    scheduleDays,
    refreshSessions,
    creating,
    skipping,
    sessionAction: hubSessionActionLabel(session),
    phaseHint: phaseCircle ? phaseEndHint(phaseCircle) : null,
    nextCanStart: nextTemplate != null && templateCanPlan(nextTemplate),
    createOnDate,
    unskipLast,
    skipNext,
    muscleRecoveryHint: catalog.muscleRecoveryHint,
  };
}
