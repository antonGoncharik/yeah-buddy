"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import { FOOD_LIST_FILTER_TABS, ownsBarcode } from "@/entities/food";
import type { Food } from "@/entities/nutrition";
import { foodSearchEmptyLine } from "@/entities/nutrition";
import { cn } from "@/shared/lib/core";
import { buttonVariants } from "@/shared/ui/button";
import { ProductDoodle } from "@/shared/ui/doodles";
import { EmptyNote, EmptyNoteCompact } from "@/shared/ui/empty-note";
import { ScreenError, ScreenLoading } from "@/shared/ui/screen-status";
import { Segmented } from "@/shared/ui/segmented";
import { CatalogFoodSection } from "./catalog-food-section";
import { FavoriteOfferCard } from "./favorite-offer-card";
import { starFoodFromOffer, toggleFoodFavorite } from "./food-favorite";
import { FoodList } from "./food-list";
import { FoodSearch } from "./food-search";
import { StarterCatalogNote } from "./starter-catalog-note";
import { useFoodPicker } from "./use-food-picker";

export function FoodPicker({
  searchPlaceholder = "Поиск продукта",
  startScan = false,
  showFavoriteOffer = false,
  skipEmptyFavorites = true,
  lumpEmptyHint = false,
  lumpHref,
  topSlot,
  hrefForFood,
  onSelectFood,
  onQuickAdd,
  quickAddLabel,
  quickAddPendingId,
  onCatalogAdded,
  stickyActions,
  hideStickyActions = false,
  stickyHideWhenSearch = false,
  listClassName,
  wrapperClassName,
  onScanConsumed,
  emptyHref,
}: {
  searchPlaceholder?: string;
  startScan?: boolean;
  showFavoriteOffer?: boolean;
  skipEmptyFavorites?: boolean;
  lumpEmptyHint?: boolean;
  lumpHref?: string;
  topSlot?: ReactNode;
  hrefForFood?: (food: Food) => string;
  onSelectFood?: (food: Food) => void;
  onQuickAdd?: (food: Food) => void;
  quickAddLabel?: (food: Food) => string | null;
  quickAddPendingId?: string | null;
  onCatalogAdded?: (food: Food, foods: Food[]) => void;
  stickyActions?: ReactNode;
  hideStickyActions?: boolean;
  /** Hide sticky actions and tighten list padding while the search field has text. */
  stickyHideWhenSearch?: boolean;
  listClassName?: string;
  wrapperClassName?: string;
  onScanConsumed?: () => void;
  /** Shown once, with one sentence, when the whole list is empty. */
  emptyHref?: string;
}) {
  const picker = useFoodPicker({ showFavoriteOffer, skipEmptyFavorites });
  const [starring, setStarring] = useState(false);

  useEffect(() => {
    if (!startScan) {
      return;
    }
    onScanConsumed?.();
  }, [onScanConsumed, startScan]);

  const {
    filter,
    setFilter,
    query,
    setQuery,
    foods,
    setFoods,
    loading,
    error,
    reload,
    listFilter,
    search,
    visibleFoods,
    shopHits,
    setShopHits,
    starterOnly,
    setStarterOnly,
    favoriteOffer,
  } = picker;

  const catalogEmpty =
    !loading &&
    !error &&
    visibleFoods.length === 0 &&
    !shopHits &&
    !search &&
    filter === "all";
  const effectiveHideSticky =
    hideStickyActions ||
    (stickyHideWhenSearch && Boolean(search)) ||
    (catalogEmpty && Boolean(emptyHref));

  const body = (
    <>
      <div className="screen-pad-x animate-rise flex flex-col gap-3">
        <FoodSearch
          value={query}
          onChange={(value) => {
            setQuery(value);
            setShopHits(false);
          }}
          placeholder={searchPlaceholder}
          startScan={startScan}
        />

        {search || !starterOnly ? null : <StarterCatalogNote />}

        {search ? null : (
          <Segmented
            value={filter}
            options={FOOD_LIST_FILTER_TABS}
            onChange={setFilter}
          />
        )}

        {showFavoriteOffer && !search && favoriteOffer.offer ? (
          <FavoriteOfferCard
            offer={favoriteOffer.offer}
            busy={starring}
            onAccept={() => {
              const target = favoriteOffer.offer;
              if (!target) {
                return;
              }
              setStarring(true);
              void starFoodFromOffer(target.foodId, setFoods, listFilter)
                .then(() => {
                  favoriteOffer.dismiss();
                  if (listFilter === "favorites") {
                    reload(true);
                  }
                })
                .finally(() => setStarring(false));
            }}
            onDismiss={favoriteOffer.dismiss}
          />
        ) : null}

        {topSlot}
      </div>

      <div
        className={cn(
          "screen-pad-x flex flex-col",
          search ? "gap-2" : "gap-4",
          effectiveHideSticky ? "pb-4" : listClassName,
        )}
      >
        {loading ? <ScreenLoading /> : null}

        {!loading && error ? (
          <ScreenError message={error} onRetry={() => reload(true)} />
        ) : null}

        {!loading && !error && visibleFoods.length > 0 ? (
          <FoodList
            foods={visibleFoods}
            wrapNames
            hrefForFood={hrefForFood}
            onSelectFood={onQuickAdd ? undefined : onSelectFood}
            onQuickAdd={onQuickAdd}
            quickAddLabel={quickAddLabel}
            quickAddPendingId={quickAddPendingId}
            onToggleFavorite={(food) =>
              void toggleFoodFavorite(food, setFoods, listFilter).then(() =>
                favoriteOffer.refresh(),
              )
            }
          />
        ) : null}

        {!loading && !error ? (
          <CatalogFoodSection
            query={query}
            barcodeTaken={ownsBarcode(foods, query)}
            lumpHref={lumpHref}
            onHits={setShopHits}
            onAdded={(food) => {
              setStarterOnly(false);
              setFoods((current) => {
                const next = [
                  food,
                  ...current.filter((item) => item.id !== food.id),
                ];
                onCatalogAdded?.(food, next);
                return next;
              });
            }}
          />
        ) : null}

        {!loading && !error && visibleFoods.length === 0 && !shopHits ? (
          search ? (
            <EmptyNoteCompact
              title={foodSearchEmptyLine(search, filter, lumpEmptyHint)}
            />
          ) : (
            <EmptyNote
              icon={<ProductDoodle className="size-6" />}
              title={foodSearchEmptyLine(search, filter, lumpEmptyHint)}
              action={
                catalogEmpty && emptyHref ? (
                  <Link
                    href={emptyHref}
                    className={cn(buttonVariants(), "h-14 gap-2 text-lg")}
                  >
                    <Plus className="size-5" aria-hidden />
                    Новый продукт
                  </Link>
                ) : undefined
              }
            />
          )
        ) : null}
      </div>

      {effectiveHideSticky || !stickyActions ? null : stickyActions}
    </>
  );

  if (!wrapperClassName) {
    return body;
  }

  return <div className={wrapperClassName}>{body}</div>;
}
