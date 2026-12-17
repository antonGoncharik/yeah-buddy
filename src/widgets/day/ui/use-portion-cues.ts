"use client";

import { useLayoutEffect, useState } from "react";
import { fetchJson, peekJson } from "@/shared/api";

export interface PortionCueChip {
  grams: number;
  label: string;
}

export interface PortionCueData {
  ready: boolean;
  userGrams: number[];
  foodGrams: number[];
  history: PortionCueChip[];
}

const EMPTY: PortionCueData = {
  ready: false,
  userGrams: [],
  foodGrams: [],
  history: [],
};

export function usePortionCueData(
  foodId?: string | null,
  options?: { enabled?: boolean },
): PortionCueData {
  const enabled = options?.enabled !== false;
  const [data, setData] = useState<PortionCueData>(() =>
    enabled ? EMPTY : { ...EMPTY, ready: true },
  );

  useLayoutEffect(() => {
    if (!enabled) {
      setData({ ready: true, userGrams: [], foodGrams: [], history: [] });
      return;
    }

    let cancelled = false;
    const cached = peekCue(foodId);
    if (cached) {
      setData({ ready: true, ...cached });
      void refreshCue(foodId);
      return () => {
        cancelled = true;
      };
    }

    setData(EMPTY);
    void loadCue(foodId).then((next) => {
      if (!cancelled) {
        setData({ ready: true, ...next });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [enabled, foodId]);

  return data;
}

function portionsUrl(foodId: string): string {
  return `/api/foods/${foodId}/portions`;
}

function peekCue(foodId?: string | null): Omit<PortionCueData, "ready"> | null {
  const userRaw = peekJson("/api/foods/frequent-grams");
  if (userRaw == null) {
    return null;
  }
  if (!foodId) {
    return {
      userGrams: readNumberList(userRaw, "grams"),
      foodGrams: [],
      history: [],
    };
  }
  const foodRaw = peekJson(portionsUrl(foodId));
  if (foodRaw == null) {
    return null;
  }
  return parseCue(userRaw, foodRaw);
}

async function loadCue(
  foodId?: string | null,
): Promise<Omit<PortionCueData, "ready">> {
  const [userRaw, foodRaw] = await Promise.all([
    fetchJson("/api/foods/frequent-grams").catch(() => null),
    foodId
      ? fetchJson(portionsUrl(foodId)).catch(() => null)
      : Promise.resolve(null),
  ]);
  return parseCue(userRaw, foodRaw);
}

async function refreshCue(foodId?: string | null): Promise<void> {
  await fetchJson("/api/foods/frequent-grams").catch(() => null);
  if (foodId) {
    await fetchJson(portionsUrl(foodId)).catch(() => null);
  }
}

function parseCue(
  userRaw: unknown,
  foodRaw: unknown,
): Omit<PortionCueData, "ready"> {
  return {
    userGrams: readNumberList(userRaw, "grams"),
    foodGrams: readNumberList(foodRaw, "frequentGrams"),
    history: readChips(foodRaw),
  };
}

function readNumberList(data: unknown, key: string): number[] {
  if (typeof data !== "object" || data == null || !(key in data)) {
    return [];
  }
  const raw = (data as Record<string, unknown>)[key];
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter(
    (item): item is number =>
      typeof item === "number" && Number.isFinite(item) && item > 0,
  );
}

function readChips(data: unknown): PortionCueChip[] {
  if (typeof data !== "object" || data == null || !("chips" in data)) {
    return [];
  }
  const raw = (data as { chips?: unknown }).chips;
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.flatMap((chip) => {
    if (typeof chip !== "object" || chip == null) {
      return [];
    }
    if (
      !("grams" in chip) ||
      typeof chip.grams !== "number" ||
      !(chip.grams > 0)
    ) {
      return [];
    }
    if (
      !("label" in chip) ||
      typeof chip.label !== "string" ||
      chip.label === ""
    ) {
      return [];
    }
    return [{ grams: chip.grams, label: chip.label }];
  });
}
