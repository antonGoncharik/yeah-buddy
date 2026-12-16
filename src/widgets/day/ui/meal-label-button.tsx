"use client";

import { Tag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { type FoodLabelResult, stashPendingFoodLabel } from "@/entities/ai";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { LabelScanCard } from "@/widgets/foods/@x/day";

const openClass =
  "border-primary/25 bg-primary/12 text-primary hover:bg-primary/16 hover:text-primary";

export function MealLabelButton({
  open,
  labeled = false,
  className,
  onClick,
}: {
  open: boolean;
  /** Tray tile with the word «Этикетка». Icon-only otherwise. */
  labeled?: boolean;
  className?: string;
  onClick: () => void;
}) {
  function toggle() {
    haptic("tick");
    onClick();
  }

  if (labeled) {
    return (
      <button
        type="button"
        aria-label="Этикетка"
        aria-expanded={open}
        className={cn(className, open && openClass)}
        onClick={toggle}
      >
        <Tag aria-hidden />
        <span className="truncate">Этикетка</span>
      </button>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      aria-label="Этикетка"
      aria-expanded={open}
      className={cn(className, open && openClass)}
      onClick={toggle}
    >
      <Tag aria-hidden />
    </Button>
  );
}

/** Same label card as the new-product form. A scan opens that form filled in. */
export function MealLabelScan({ href }: { href: string }) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  function onScanned(result: FoodLabelResult) {
    if (leaving) {
      return;
    }
    setLeaving(true);
    stashPendingFoodLabel(result);
    router.push(href);
  }

  return <LabelScanCard embedded disabled={leaving} onScanned={onScanned} />;
}
