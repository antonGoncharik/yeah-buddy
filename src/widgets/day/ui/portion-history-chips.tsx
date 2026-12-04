"use client";

import { useEffect, useState } from "react";
import { cachedGet } from "@/shared/api";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";

interface PortionChip {
  grams: number;
  label: string;
}

export function PortionHistoryChips({
  foodId,
  compact = false,
  onPick,
}: {
  foodId: string;
  compact?: boolean;
  onPick: (grams: number) => void;
}) {
  const [chips, setChips] = useState<PortionChip[]>([]);

  useEffect(() => {
    let cancelled = false;
    void cachedGet(`/api/foods/${foodId}/portions`, (data) => {
      if (!cancelled) {
        setChips(readChips(data));
      }
      return true;
    }).catch(() => {
      if (!cancelled) {
        setChips([]);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [foodId]);

  if (chips.length === 0) {
    return null;
  }

  if (compact) {
    return (
      <div
        className={cn(
          "grid gap-1.5",
          chips.length === 1
            ? "grid-cols-1"
            : chips.length === 2
              ? "grid-cols-2"
              : "grid-cols-3",
        )}
      >
        {chips.map((chip) => (
          <button
            key={chip.label}
            type="button"
            className="h-8 min-w-0 truncate rounded-xl bg-secondary px-2.5 text-xs font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80 active:scale-95"
            onClick={() => {
              haptic("tick");
              onPick(chip.grams);
            }}
          >
            {chip.label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {chips.map((chip) => (
        <Button
          key={chip.label}
          type="button"
          variant="secondary"
          className="h-12 text-base"
          onClick={() => {
            haptic("tick");
            onPick(chip.grams);
          }}
        >
          {chip.label}
        </Button>
      ))}
    </div>
  );
}

function readChips(data: unknown): PortionChip[] {
  if (typeof data !== "object" || data == null || !("chips" in data)) {
    return [];
  }
  if (!Array.isArray(data.chips)) {
    return [];
  }
  return data.chips.flatMap((chip) => {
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
