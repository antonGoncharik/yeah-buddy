"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cachedGet, fetchJson, isRecord, mapRecordList } from "@/shared/api";
import { LOAD_FAILED } from "@/shared/lib/core";
import { DIARY_RANGE_OPTIONS } from "../model/diary-range";

export const HISTORY_RANGE_OPTIONS = DIARY_RANGE_OPTIONS;

export function readCursorPage<T>(
  data: unknown,
  parseItem: (row: Record<string, unknown>) => T | null,
): { items: T[]; next_before: string | null } {
  if (!isRecord(data)) {
    return { items: [], next_before: null };
  }

  return {
    items: mapRecordList(data.items, parseItem),
    next_before: typeof data.next_before === "string" ? data.next_before : null,
  };
}

export function useCursorHistory<T>(
  path: string,
  parseItem: (row: Record<string, unknown>) => T | null,
) {
  const parseRef = useRef(parseItem);
  parseRef.current = parseItem;

  const [items, setItems] = useState<T[]>([]);
  const [nextBefore, setNextBefore] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadGen = useRef(0);

  const load = useCallback(
    async (before?: string) => {
      const gen = ++loadGen.current;
      const appending = Boolean(before);
      if (appending) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const query = before
          ? `?before=${encodeURIComponent(before)}&limit=40`
          : "?limit=90";
        const url = `${path}${query}`;
        if (appending) {
          const data = await fetchJson(url);
          if (gen !== loadGen.current) {
            return;
          }
          const page = readCursorPage(data, parseRef.current);
          setItems((current) => [...current, ...page.items]);
          setNextBefore(page.next_before);
        } else {
          await cachedGet(url, (data) => {
            if (gen !== loadGen.current) {
              return true;
            }
            const page = readCursorPage(data, parseRef.current);
            setItems(page.items);
            setNextBefore(page.next_before);
            return true;
          });
          if (gen !== loadGen.current) {
            return;
          }
        }
      } catch {
        if (gen !== loadGen.current) {
          return;
        }
        setError(LOAD_FAILED);
        if (!appending) {
          setItems([]);
          setNextBefore(null);
        }
      } finally {
        if (gen === loadGen.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [path],
  );

  useEffect(() => {
    void load();
  }, [load]);

  return { items, nextBefore, loading, loadingMore, error, load };
}
