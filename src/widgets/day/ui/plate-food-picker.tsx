"use client";

import { useEffect } from "react";
import type { Food } from "@/entities/nutrition";
import { Button } from "@/shared/ui/button";
import { FoodPicker } from "@/widgets/foods/@x/day";

export function PlateFoodPicker({
  title,
  onPick,
  onClose,
}: {
  title: string;
  onPick: (food: Food) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="app-safe-pad fixed inset-x-0 top-[var(--app-visual-top,0px)] bottom-[var(--app-fixed-bottom,0px)] z-40 flex flex-col bg-background pb-[max(0.75rem,var(--app-safe-bottom))]">
      <div className="mx-auto flex w-full max-w-lg min-h-0 flex-1 flex-col px-4">
        <div className="mb-2 flex shrink-0 items-center justify-between gap-2 pt-1">
          <p className="min-w-0 flex-1 truncate text-lg font-semibold tracking-tight">
            {title}
          </p>
          <Button
            type="button"
            variant="ghost"
            className="h-9 shrink-0 px-3 text-sm"
            onClick={onClose}
          >
            Отмена
          </Button>
        </div>

        <FoodPicker
          showFavoriteOffer
          wrapperClassName="flex min-h-0 flex-1 flex-col"
          listClassName="min-h-0 flex-1 overflow-y-auto overscroll-contain py-2"
          onSelectFood={onPick}
          onCatalogAdded={(food) => onPick(food)}
        />
      </div>
    </div>
  );
}
