"use client";

import { useEffect, useState } from "react";
import { buildQuickGramButtons } from "@/entities/food";
import { formatGrams } from "@/entities/nutrition";
import { cachedGet } from "@/shared/api";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";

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

function sameGrams(left: number, right: number | null | undefined): boolean {
  if (right == null || !Number.isFinite(right)) {
    return false;
  }
  return Math.round(left * 10) === Math.round(right * 10);
}

export function GramChips({
  onPick,
  foodId,
  currentGrams,
  defaultPortionG,
  defaultPortionLabel,
  compact = false,
}: {
  onPick: (grams: number) => void;
  foodId?: string | null;
  currentGrams?: number | null;
  defaultPortionG?: number | null;
  defaultPortionLabel?: string | null;
  compact?: boolean;
}) {
  const [userGrams, setUserGrams] = useState<number[]>([]);
  const [foodGrams, setFoodGrams] = useState<number[]>([]);

  useEffect(() => {
    let cancelled = false;
    void cachedGet("/api/foods/frequent-grams", (data) => {
      if (!cancelled) {
        setUserGrams(readNumberList(data, "grams"));
      }
      return true;
    }).catch(() => {
      if (!cancelled) {
        setUserGrams([]);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!foodId) {
      setFoodGrams([]);
      return;
    }
    let cancelled = false;
    void cachedGet(`/api/foods/${foodId}/portions`, (data) => {
      if (!cancelled) {
        setFoodGrams(readNumberList(data, "frequentGrams"));
      }
      return true;
    }).catch(() => {
      if (!cancelled) {
        setFoodGrams([]);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [foodId]);

  const options = buildQuickGramButtons({ foodGrams, userGrams });

  if (compact) {
    return (
      <div className="flex flex-col gap-1.5">
        {defaultPortionG ? (
          <button
            type="button"
            className="h-8 truncate rounded-xl bg-secondary px-2.5 text-xs font-semibold text-secondary-foreground transition-colors hover:bg-secondary/80 active:scale-95"
            onClick={() => {
              haptic("tick");
              onPick(defaultPortionG);
            }}
          >
            {defaultPortionLabel
              ? `Стандартная порция · ${defaultPortionLabel}`
              : "Стандартная порция"}
          </button>
        ) : null}
        <div className="grid grid-cols-4 gap-1.5">
          {options.map(({ grams, frequent }) => {
            const active = sameGrams(grams, currentGrams);
            return (
              <button
                key={grams}
                type="button"
                className={cn(
                  "font-num relative flex h-9 items-center justify-center rounded-xl border text-xs font-semibold transition-colors active:scale-95",
                  active
                    ? "border-primary/45 bg-primary/14 text-primary"
                    : frequent
                      ? "border-primary/25 bg-primary/[0.06] text-foreground hover:bg-primary/10"
                      : "border-border/70 bg-card text-foreground hover:bg-muted",
                )}
                onClick={() => {
                  haptic("tick");
                  onPick(grams);
                }}
              >
                {formatGrams(grams)}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {defaultPortionG ? (
        <Button
          type="button"
          variant="secondary"
          className="h-14 text-base"
          onClick={() => {
            haptic("tick");
            onPick(defaultPortionG);
          }}
        >
          {defaultPortionLabel
            ? `Стандартная порция · ${defaultPortionLabel}`
            : "Стандартная порция"}
        </Button>
      ) : null}
      <div className="grid grid-cols-4 gap-1.5">
        {options.map(({ grams, frequent }) => {
          const active = sameGrams(grams, currentGrams);
          return (
            <Button
              key={grams}
              type="button"
              variant="outline"
              className={cn(
                "font-num h-11 rounded-xl text-sm font-semibold",
                active &&
                  "border-primary/45 bg-primary/14 text-primary hover:bg-primary/18",
                !active &&
                  frequent &&
                  "border-primary/25 bg-primary/[0.06] hover:bg-primary/10",
              )}
              onClick={() => {
                haptic("tick");
                onPick(grams);
              }}
            >
              {formatGrams(grams)}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
