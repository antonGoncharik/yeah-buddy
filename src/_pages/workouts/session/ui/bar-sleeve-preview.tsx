"use client";

import type { SidePlate } from "@/entities/workout";
import { PLATE_DRAW, plateColor } from "@/entities/workout";

export function BarSleevePreview({
  plates,
  className = "h-6 w-auto shrink-0 text-foreground",
  tight = false,
}: {
  plates: readonly number[];
  className?: string;
  /** Crop the drawing to the plates. The set row keeps a stable width. */
  tight?: boolean;
}) {
  const gap = 0.45;
  let cursor = 3.2;
  const items = plates.map((kg, index) => {
    const dim = PLATE_DRAW[kg as SidePlate] ?? { w: 2, h: 8 };
    const x = cursor;
    cursor += dim.w + gap;
    return { key: `${index}-${kg}`, kg, x, w: dim.w, h: dim.h };
  });
  const totalWidth = tight ? cursor + 2.4 : Math.max(18, cursor + 3.2);

  return (
    <svg aria-hidden viewBox={`0 -11 ${totalWidth} 22`} className={className}>
      <rect
        x="0"
        y="-0.85"
        width={totalWidth - 0.6}
        height="1.7"
        rx="0.85"
        fill="currentColor"
        fillOpacity="0.4"
      />
      <rect
        x="1.6"
        y="-4.2"
        width="1.1"
        height="8.4"
        rx="0.45"
        fill="currentColor"
        fillOpacity="0.65"
      />
      {items.map((plate) => (
        <rect
          key={plate.key}
          x={plate.x}
          y={-plate.h / 2}
          width={plate.w}
          height={plate.h}
          rx="0.55"
          fill={plateColor(plate.kg)}
        />
      ))}
      <circle
        cx={cursor + 0.8}
        cy="0"
        r="1.1"
        fill="currentColor"
        fillOpacity="0.7"
      />
    </svg>
  );
}
