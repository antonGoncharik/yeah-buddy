"use client";

import { useState } from "react";
import type {
  CatalogExerciseSummary,
  ExerciseWithMax,
} from "@/entities/workout";
import { readExerciseWithMaxFromApi } from "@/entities/workout";
import { patchJson } from "@/shared/api";
import { LOAD_FAILED } from "@/shared/lib/core";

export function useExerciseCatalogLink({
  exerciseId,
  onLinked,
}: {
  exerciseId: string;
  onLinked: (next: ExerciseWithMax) => void;
}) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);

  async function linkCatalog(item: CatalogExerciseSummary | null) {
    setPendingId(item?.id ?? "unlink");
    setLinkError(null);
    try {
      const data = await patchJson(
        `/api/exercises/${exerciseId}/catalog-link`,
        {
          catalog_exercise_id: item?.id ?? null,
        },
      );
      const next = readExerciseWithMaxFromApi(data);
      if (!next) {
        throw new Error(LOAD_FAILED);
      }
      onLinked(next);
      return next;
    } catch {
      setLinkError(LOAD_FAILED);
      return null;
    } finally {
      setPendingId(null);
    }
  }

  return { pendingId, linkError, setLinkError, linkCatalog };
}
