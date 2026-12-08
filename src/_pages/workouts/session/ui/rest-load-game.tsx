"use client";

import { useState } from "react";
import {
  addSidePlate,
  loadedKg,
  loadStatus,
  plateColor,
  plateLabel,
  restLoadLine,
  SIDE_PLATES,
  undoSidePlate,
} from "@/entities/workout";
import { cn } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { LoadBar } from "@/widgets/workout";

export function RestLoadGame({ targetKg }: { targetKg: number }) {
  const [plates, setPlates] = useState<number[]>([]);
  const currentKg = loadedKg(plates);
  const status = loadStatus(currentKg, targetKg);
  const line = restLoadLine(currentKg, targetKg);

  function setNext(next: number[]) {
    const prev = loadStatus(loadedKg(plates), targetKg);
    const nextStatus = loadStatus(loadedKg(next), targetKg);
    if (nextStatus === "hit" && prev !== "hit") {
      haptic("success");
    } else if (nextStatus === "over" && prev !== "over") {
      haptic("error");
    } else {
      haptic("tap");
    }
    setPlates(next);
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-2",
        status === "hit" && "animate-recap-glow",
      )}
    >
      <button
        type="button"
        className="flex flex-col items-center gap-1 pt-1"
        aria-label="Сбросить блины"
        onClick={() => {
          if (plates.length === 0) {
            return;
          }
          haptic("tick");
          setPlates([]);
        }}
      >
        <LoadBar plates={plates} over={status === "over"} className="h-16" />
        <p
          className={cn(
            "text-sm font-medium",
            status === "over"
              ? "text-destructive"
              : status === "hit"
                ? "text-foreground"
                : "text-muted-foreground",
          )}
        >
          {line}
        </p>
      </button>
      <div className="grid grid-cols-4 gap-2">
        {SIDE_PLATES.map((plate) => (
          <Button
            key={plate}
            type="button"
            variant="outline"
            className="font-num h-16 gap-1.5 px-1.5 text-base font-semibold"
            onClick={() => setNext(addSidePlate(plates, plate))}
          >
            <span
              aria-hidden
              className="size-2 shrink-0 rounded-full"
              style={{ background: plateColor(plate) }}
            />
            {plateLabel(plate)}
          </Button>
        ))}
        <Button
          type="button"
          variant="ghost"
          className="h-16 px-1.5 text-lg"
          disabled={plates.length === 0}
          onClick={() => setNext(undoSidePlate(plates))}
        >
          Снять
        </Button>
      </div>
    </div>
  );
}
