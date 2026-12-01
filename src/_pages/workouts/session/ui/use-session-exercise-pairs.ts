"use client";

import { useEffect, useState } from "react";

import type { SessionDetail } from "@/entities/workout";
import {
  hasStoredSessionPairs,
  pairsFromSupersetGroups,
  pruneSessionPairs,
  readSessionPairs,
  writeSessionPairs,
} from "@/entities/workout";

export function useSessionExercisePairs(
  sessionId: string | undefined,
  exercises: SessionDetail["exercises"] | undefined,
) {
  const [pairs, setPairs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!sessionId) {
      return;
    }
    setPairs(readSessionPairs(sessionId));
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId || !exercises?.length) {
      return;
    }
    const ids = new Set(exercises.map((item) => item.id));
    setPairs((current) => {
      const base = hasStoredSessionPairs(sessionId)
        ? current
        : pairsFromSupersetGroups(exercises);
      const pruned = pruneSessionPairs(base, ids);
      if (
        hasStoredSessionPairs(sessionId) &&
        JSON.stringify(pruned) === JSON.stringify(current)
      ) {
        return current;
      }
      writeSessionPairs(sessionId, pruned);
      return pruned;
    });
  }, [sessionId, exercises]);

  return { pairs, setPairs };
}
