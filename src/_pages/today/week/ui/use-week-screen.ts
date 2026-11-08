"use client";

import { useCallback, useEffect, useState } from "react";
import { parseWeekPayload, type WeekSnapshot } from "@/entities/day";
import { cachedGet } from "@/shared/api";
import { LOAD_FAILED, useFirstLoad } from "@/shared/lib/core";

export function useWeekScreen() {
  const [week, setWeek] = useState<WeekSnapshot | null>(null);
  const { loading, begin, done } = useFirstLoad();
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    begin();
    setError(null);

    try {
      await cachedGet(
        "/api/days/week",
        (data) => {
          const next = parseWeekPayload(data);
          if (!next) {
            return false;
          }
          setWeek(next);
          return true;
        },
        () => done(true),
      );
      done(true);
    } catch {
      setError(LOAD_FAILED);
      setWeek(null);
      done(false);
    }
  }, [begin, done]);

  useEffect(() => {
    void load();
  }, [load]);

  return { week, loading, error, load };
}
