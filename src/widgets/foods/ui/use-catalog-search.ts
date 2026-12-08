"use client";

import { useEffect, useRef, useState } from "react";

import {
  type CatalogFood,
  catalogSearchTokens,
  parseBarcodeEan,
  parseCatalogFoodList,
  parseCatalogFoodPayload,
} from "@/entities/food";

export function useCatalogSearch(query: string): {
  foods: CatalogFood[];
  loading: boolean;
  unknownCode: boolean;
  dismiss: (id: string) => void;
} {
  const [foods, setFoods] = useState<CatalogFood[]>([]);
  const [missedCode, setMissedCode] = useState(false);
  const [loadedNeedle, setLoadedNeedle] = useState("");
  const requestIdRef = useRef(0);
  const needle = query.trim();
  const ean = parseBarcodeEan(needle);
  const searching = ean != null || catalogSearchTokens(query) != null;

  useEffect(() => {
    if (!searching) {
      requestIdRef.current += 1;
      setFoods([]);
      setMissedCode(false);
      setLoadedNeedle("");
      return;
    }

    const requestId = ++requestIdRef.current;
    const delay = ean ? 400 : 200;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const found = ean
            ? await loadBarcode(ean, controller.signal)
            : {
                foods: await loadNameSearch(needle, controller.signal),
                missed: false,
              };
          if (requestId !== requestIdRef.current || controller.signal.aborted) {
            return;
          }
          setFoods(found.foods);
          setMissedCode(found.missed);
        } catch (error) {
          if (
            requestId !== requestIdRef.current ||
            controller.signal.aborted ||
            isAbortError(error)
          ) {
            return;
          }
          setFoods([]);
          setMissedCode(false);
        } finally {
          if (
            requestId === requestIdRef.current &&
            !controller.signal.aborted
          ) {
            setLoadedNeedle(needle);
          }
        }
      })();
    }, delay);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [ean, needle, searching]);

  function dismiss(id: string) {
    setFoods((current) => current.filter((food) => food.id !== id));
  }

  const settled = searching && loadedNeedle === needle;
  return {
    foods: settled ? foods : [],
    loading: searching && loadedNeedle !== needle,
    unknownCode: settled && missedCode && foods.length === 0,
    dismiss,
  };
}

async function loadNameSearch(
  needle: string,
  signal: AbortSignal,
): Promise<CatalogFood[]> {
  const response = await fetch(
    `/api/catalog-foods?q=${encodeURIComponent(needle)}`,
    { signal },
  );
  if (!response.ok) {
    throw new Error("load failed");
  }
  return parseCatalogFoodList(await response.json());
}

async function loadBarcode(
  ean: string,
  signal: AbortSignal,
): Promise<{ foods: CatalogFood[]; missed: boolean }> {
  const response = await fetch(`/api/catalog-foods/barcode/${ean}`, { signal });
  if (response.status === 404) {
    return { foods: [], missed: true };
  }
  if (!response.ok) {
    throw new Error("load failed");
  }
  const food = parseCatalogFoodPayload(await response.json());
  return { foods: food ? [food] : [], missed: !food };
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}
