"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import {
  type CatalogFood,
  catalogSearchTokens,
  parseBarcodeEan,
  readFoodPayload,
} from "@/entities/food";
import type { Food } from "@/entities/nutrition";
import { postJson } from "@/shared/api";
import { LOAD_FAILED } from "@/shared/lib/core";
import { CatalogFoodList } from "./food-list";
import { UnknownBarcodeCard } from "./unknown-barcode-card";
import { useCatalogSearch } from "./use-catalog-search";

export function CatalogFoodSection({
  query,
  onAdded,
  onHits,
  barcodeTaken = false,
  lumpHref,
}: {
  query: string;
  onAdded: (food: Food) => void | Promise<void>;
  onHits?: (hasHits: boolean) => void;
  barcodeTaken?: boolean;
  lumpHref?: string;
}) {
  const catalog = useCatalogSearch(query);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hasHits = catalog.foods.length > 0;
  const ean = parseBarcodeEan(query.trim());
  const showCatalog = hasHits || (catalog.loading && !barcodeTaken);
  const showOwn =
    ean != null &&
    catalog.unknownCode &&
    !barcodeTaken &&
    !catalog.loading &&
    !hasHits;

  useLayoutEffect(() => {
    onHits?.(showCatalog || showOwn);
  }, [showCatalog, showOwn, onHits]);

  useEffect(() => {
    return () => onHits?.(false);
  }, [onHits]);

  async function addFromCatalog(item: CatalogFood) {
    setPendingId(item.id);
    setError(null);
    try {
      const data = await postJson(`/api/catalog-foods/${item.id}/add`, {});
      const food = readFoodPayload(data);
      if (!food) {
        throw new Error(LOAD_FAILED);
      }
      catalog.dismiss(item.id);
      await onAdded(food);
    } catch {
      setError(LOAD_FAILED);
    } finally {
      setPendingId(null);
    }
  }

  if (!catalogSearchActive(query)) {
    return null;
  }

  if (!showCatalog && !showOwn && !error) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2">
      {showCatalog ? (
        <h3 className="px-1 pt-1 text-sm font-medium text-muted-foreground">
          Каталог
        </h3>
      ) : null}
      {error ? (
        <p className="px-1 text-base leading-snug text-destructive">{error}</p>
      ) : null}
      {showCatalog && catalog.loading && !hasHits ? (
        <p className="px-1 text-sm text-muted-foreground">Ищем…</p>
      ) : null}
      {hasHits ? (
        <CatalogFoodList
          foods={catalog.foods}
          pendingId={pendingId}
          onSelectFood={(item) => void addFromCatalog(item)}
        />
      ) : null}
      {showOwn && ean ? (
        <UnknownBarcodeCard
          key={ean}
          ean={ean}
          lumpHref={lumpHref}
          onSaved={onAdded}
        />
      ) : null}
    </div>
  );
}

export function catalogSearchActive(query: string): boolean {
  return parseBarcodeEan(query) != null || catalogSearchTokens(query) != null;
}
