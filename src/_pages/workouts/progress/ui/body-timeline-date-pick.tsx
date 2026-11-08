"use client";

import { formatIsoDate } from "@/entities/day";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";

export function BodyTimelineDatePick({
  label,
  photos,
  selected,
  onPick,
}: {
  label: string;
  photos: Array<{ date: string }>;
  selected: string | null;
  onPick: (date: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      {photos.map((photo) => (
        <Button
          key={`${label}-${photo.date}`}
          type="button"
          variant={photo.date === selected ? "secondary" : "outline"}
          className="min-h-11"
          onClick={() => {
            haptic("tick");
            onPick(photo.date);
          }}
        >
          {formatIsoDate(photo.date, "d MMM")}
        </Button>
      ))}
    </div>
  );
}
