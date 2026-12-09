"use client";

import { useEffect, useRef, useState } from "react";

import {
  type CatalogExerciseSummary,
  catalogExerciseSearchTokens,
  parseCatalogExerciseList,
} from "@/entities/workout";

export function useCatalogExerciseSearch(query: string): {
  exercises: CatalogExerciseSummary[];
  loading: boolean;
} {
  const [exercises, setExercises] = useState<CatalogExerciseSummary[]>([]);
  const [loadedNeedle, setLoadedNeedle] = useState("");
  const requestIdRef = useRef(0);
  const needle = query.trim();
  const searching = catalogExerciseSearchTokens(query) != null;

  useEffect(() => {
    if (!searching) {
      requestIdRef.current += 1;
      setExercises([]);
      setLoadedNeedle("");
      return;
    }

    const requestId = ++requestIdRef.current;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await fetch(
            `/api/catalog-exercises?q=${encodeURIComponent(needle)}`,
            { signal: controller.signal },
          );
          if (!response.ok) {
            throw new Error("load failed");
          }
          const hits = parseCatalogExerciseList(await response.json());
          if (requestId !== requestIdRef.current || controller.signal.aborted) {
            return;
          }
          setExercises(hits);
        } catch (error) {
          if (
            requestId !== requestIdRef.current ||
            controller.signal.aborted ||
            (error instanceof Error && error.name === "AbortError")
          ) {
            return;
          }
          setExercises([]);
        } finally {
          if (
            requestId === requestIdRef.current &&
            !controller.signal.aborted
          ) {
            setLoadedNeedle(needle);
          }
        }
      })();
    }, 200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [needle, searching]);

  return {
    exercises: searching ? exercises : [],
    loading: searching && loadedNeedle !== needle,
  };
}

export function catalogExerciseSearchActive(query: string): boolean {
  return catalogExerciseSearchTokens(query) != null;
}
