"use client";

import type { SidePlate } from "@/entities/workout";
import { PLATE_DRAW, plateColor } from "@/entities/workout";
import { cn } from "@/shared/lib/core";

export function LoadBar({
  plates,
  over,
  className,
}: {
  plates: ReadonlyArray<number>;
  over: boolean;
  className?: string;
}) {
  const sleeve = 9.2;
  const gap = 0.35;
  let cursor = sleeve;
  const drawn = plates.map((kg, index) => {
    const size = plateSize(kg);
    const x = cursor;
    cursor += size.w + gap;
    return { kg, x, size, pop: index === plates.length - 1 };
  });
  const reach = Math.max(28, cursor + 2.4);
  const last = drawn.at(-1);

  return (
    <svg
      aria-hidden
      viewBox={`${-reach} -11 ${reach * 2} 22`}
      className={cn(
        "h-11 w-full text-foreground",
        over && "animate-dumbbell-wiggle",
        className,
      )}
    >
      <rect
        x={-reach + 1.2}
        y="-0.75"
        width={reach * 2 - 2.4}
        height="1.5"
        rx="0.75"
        fill="currentColor"
        fillOpacity="0.45"
      />
      <rect
        x={-sleeve + 0.4}
        y="-0.55"
        width={(sleeve - 0.4) * 2}
        height="1.1"
        rx="0.55"
        fill="currentColor"
        fillOpacity="0.72"
      />
      {drawn.length === 0 ? (
        <>
          <Collar x={-sleeve} />
          <Collar x={sleeve} />
        </>
      ) : null}
      {drawn.map((plate) => (
        <g key={`${plate.x}-${plate.kg}`}>
          <PlateRect side={-1} plate={plate} />
          <PlateRect side={1} plate={plate} />
        </g>
      ))}
      {last ? (
        <>
          <Collar x={-(last.x + last.size.w + 0.9)} pop={over && last.pop} />
          <Collar x={last.x + last.size.w + 0.9} pop={over && last.pop} />
        </>
      ) : null}
    </svg>
  );
}

function PlateRect({
  side,
  plate,
}: {
  side: 1 | -1;
  plate: {
    kg: number;
    x: number;
    size: { w: number; h: number };
    pop: boolean;
  };
}) {
  const x = side < 0 ? -(plate.x + plate.size.w) : plate.x;
  return (
    <rect
      className={plate.pop ? "doodle-plate-extra" : undefined}
      x={x}
      y={-plate.size.h / 2}
      width={plate.size.w}
      height={plate.size.h}
      rx="0.6"
      fill={plateColor(plate.kg)}
    />
  );
}

function Collar({ x, pop = false }: { x: number; pop?: boolean }) {
  return (
    <circle
      className={pop ? "doodle-plate-extra" : undefined}
      cx={x}
      cy="0"
      r="1.15"
      fill="currentColor"
    />
  );
}

function plateSize(kg: number): { w: number; h: number } {
  const found = PLATE_DRAW[kg as SidePlate];
  if (found) {
    return found;
  }
  return { w: 2, h: 8 };
}
