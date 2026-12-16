"use client";

import { useEffect, useState } from "react";
import {
  EMPTY_HUB_SESSION,
  type HubSessionState,
  readHubSessionState,
} from "@/entities/workout";
import { fetchJson, peekJson } from "@/shared/api";

function sessionsUrl(date: string): string {
  return `/api/sessions?date=${encodeURIComponent(date)}`;
}

function readKnownSession(
  known: unknown,
  date: string,
): HubSessionState | null {
  if (known != null) {
    return readHubSessionState(known);
  }
  const cached = peekJson(sessionsUrl(date));
  return cached != null ? readHubSessionState(cached) : null;
}

export function useTodayWorkoutPeek(
  enabled: boolean,
  date: string,
  known: unknown,
) {
  const [state, setState] = useState<HubSessionState | null>(() =>
    enabled ? readKnownSession(known, date) : null,
  );

  useEffect(() => {
    if (!enabled) {
      setState(null);
      return;
    }

    const resolved = readKnownSession(known, date);
    if (resolved) {
      setState(resolved);
      return;
    }

    let cancel = false;
    void fetchJson(sessionsUrl(date))
      .then((data) => {
        if (!cancel) {
          setState(readHubSessionState(data));
        }
      })
      .catch(() => {
        if (!cancel) {
          setState(EMPTY_HUB_SESSION);
        }
      });

    return () => {
      cancel = true;
    };
  }, [date, enabled, known]);

  return state;
}
