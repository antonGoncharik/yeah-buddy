"use client";

import { Minus, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { cn, useRepeatPress } from "@/shared/lib/core";
import { handleNumericEnter } from "@/shared/lib/form";
import { haptic } from "@/shared/lib/telegram";
import { Input } from "@/shared/ui/input";
import { stepYieldGrams } from "../model/yield";

export function GramsStepperInput({
  value,
  onChange,
  size = "lg",
  inputClassName,
  "aria-label": ariaLabel = "Граммы",
  "aria-invalid": ariaInvalid,
}: {
  value: string;
  onChange: (value: string) => void;
  size?: "sm" | "md" | "lg";
  inputClassName?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
}) {
  const large = size === "lg";
  const small = size === "sm";

  function step(direction: -1 | 1) {
    haptic("tick");
    onChange(stepYieldGrams(value, direction));
  }

  return (
    <div className="flex items-center gap-2">
      <GramStep
        label="Меньше"
        large={large}
        small={small}
        onStep={() => step(-1)}
      >
        <Minus className={large ? "size-5" : small ? "size-3.5" : "size-4"} />
      </GramStep>
      <Input
        inputMode="decimal"
        enterKeyHint="done"
        value={value}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        onFocus={(event) => {
          const target = event.currentTarget;
          requestAnimationFrame(() => {
            if (document.activeElement === target) {
              target.select();
            }
          });
        }}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleNumericEnter}
        className={cn(
          "min-w-0 flex-1 px-2 text-center font-semibold tabular-nums",
          large ? "h-14 text-2xl" : small ? "h-10 text-base" : "h-12 text-base",
          inputClassName,
        )}
      />
      <GramStep
        label="Больше"
        large={large}
        small={small}
        onStep={() => step(1)}
      >
        <Plus className={large ? "size-5" : small ? "size-3.5" : "size-4"} />
      </GramStep>
    </div>
  );
}

function GramStep({
  label,
  large,
  small,
  onStep,
  children,
}: {
  label: string;
  large: boolean;
  small: boolean;
  onStep: () => void;
  children: ReactNode;
}) {
  const repeat = useRepeatPress(onStep);
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "flex shrink-0 select-none items-center justify-center rounded-xl bg-muted/60 transition-[transform,background-color] duration-150 hover:bg-muted active:scale-95",
        large ? "size-14" : small ? "size-10" : "size-12",
      )}
      {...repeat}
    >
      {children}
    </button>
  );
}
