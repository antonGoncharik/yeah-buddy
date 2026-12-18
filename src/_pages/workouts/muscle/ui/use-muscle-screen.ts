"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { trackClientEvent } from "@/entities/growth/analytics";
import type {
  MuscleBodyView,
  MuscleDisplayMode,
  MuscleId,
  MuscleSnapshot,
} from "@/entities/workout";
import { parseMuscleSnapshot } from "@/entities/workout";
import { cachedGet } from "@/shared/api";
import { LOAD_FAILED, useFirstLoad } from "@/shared/lib/core";

export type MuscleHorizon = "7" | "14" | "30" | "90" | "180";

export function useMuscleScreen() {
  const [snapshot, setSnapshot] = useState<MuscleSnapshot | null>(null);
  const [horizon, setHorizon] = useState<MuscleHorizon>("14");
  const [view, setView] = useState<MuscleBodyView>("front");
  const [displayMode, setDisplayMode] = useState<MuscleDisplayMode>("volume");
  const [selectedId, setSelectedId] = useState<MuscleId | null>(null);
  const { loading, begin, done } = useFirstLoad();
  const [error, setError] = useState<string | null>(null);
  const loadGen = useRef(0);

  const load = useCallback(async () => {
    const gen = ++loadGen.current;
    begin();
    setError(null);
    const path =
      horizon === "7"
        ? `/api/muscles?days=${horizon}&week=calendar`
        : `/api/muscles?days=${horizon}`;

    try {
      await cachedGet(
        path,
        (data) => {
          if (gen !== loadGen.current) {
            return true;
          }
          const next = parseMuscleSnapshot(data);
          if (!next) {
            return false;
          }
          setSnapshot(next);
          void trackClientEvent("muscle_map_opened", {
            horizon_days: next.horizon_days,
          });
          void trackClientEvent("muscles_view", {
            horizon_days: next.horizon_days,
          });
          return true;
        },
        () => {
          if (gen === loadGen.current) {
            done(true);
          }
        },
      );
      if (gen !== loadGen.current) {
        return;
      }
      done(true);
    } catch {
      if (gen !== loadGen.current) {
        return;
      }
      setError(LOAD_FAILED);
      setSnapshot(null);
      done(false);
    }
  }, [begin, done, horizon]);

  useEffect(() => {
    void load();
  }, [load]);

  const visibleMuscles = useMemo(() => {
    if (!snapshot) {
      return [];
    }
    return snapshot.muscles.filter((item) => item.view === view);
  }, [snapshot, view]);

  const selected = useMemo(() => {
    if (!snapshot || !selectedId) {
      return null;
    }
    return snapshot.muscles.find((item) => item.id === selectedId) ?? null;
  }, [selectedId, snapshot]);

  const selectedHits = useMemo(() => {
    if (!snapshot || !selectedId) {
      return [];
    }
    return snapshot.hits_by_muscle[selectedId] ?? [];
  }, [selectedId, snapshot]);

  return {
    snapshot,
    loading,
    error,
    load,
    horizon,
    setHorizon,
    view,
    setView,
    displayMode,
    setDisplayMode,
    selectedId,
    setSelectedId,
    visibleMuscles,
    selected,
    selectedHits,
  };
}
