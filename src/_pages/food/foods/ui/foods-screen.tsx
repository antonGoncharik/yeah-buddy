"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { writeJson } from "@/shared/api";
import { cn } from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import { buttonVariants } from "@/shared/ui/button";
import { StickyActions } from "@/shared/ui/sticky-actions";
import { FoodPicker, foodsApiUrl } from "@/widgets/foods";

export function FoodsScreen() {
  return (
    <div className="flex flex-col gap-4">
      <AppHeader title="Продукты" backHref="/settings" />

      <FoodPicker
        emptyHref="/food/new"
        listClassName="pb-24"
        onCatalogAdded={(_food, foods) => {
          writeJson(foodsApiUrl("all"), { foods });
        }}
        stickyActions={
          <StickyActions>
            <Link
              href="/food/new"
              className={cn(buttonVariants(), "h-14 w-full gap-2 text-lg")}
            >
              <Plus className="size-5" aria-hidden />
              Новый продукт
            </Link>
            <Link
              href="/food/recipe"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-12 w-full text-base",
              )}
            >
              Своя кастрюля
            </Link>
          </StickyActions>
        }
      />
    </div>
  );
}
