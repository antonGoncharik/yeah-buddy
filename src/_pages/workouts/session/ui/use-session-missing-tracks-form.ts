"use client";

import { useMemo, useState } from "react";

import type { Exercise } from "@/entities/workout";
import { buildMissingTrackEntries } from "@/entities/workout";

export function useSessionMissingTracksForm(exercises: Exercise[]) {
  const [values, setValues] = useState<Record<string, string>>({});

  const filled = useMemo(
    () => buildMissingTrackEntries(exercises, values),
    [exercises, values],
  );

  return { values, setValues, filled };
}
