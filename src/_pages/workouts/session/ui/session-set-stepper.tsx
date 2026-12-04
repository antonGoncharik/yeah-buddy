"use client";

import { Minus, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { useRepeatPress } from "@/shared/lib/core";
import {
  handleNumericEnter,
  sanitizeDecimalDraft,
  sanitizeIntegerDraft,
} from "@/shared/lib/form";
import { Input } from "@/shared/ui/input";

function StepButton({
  label,
  disabled,
  onStep,
  children,
}: {
  label: string;
  disabled: boolean;
  onStep: () => void;
  children: ReactNode;
}) {
  const repeat = useRepeatPress(onStep, disabled);
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      className="flex size-12 shrink-0 select-none items-center justify-center rounded-xl border border-border/75 bg-card shadow-2xs transition-[transform,background-color] duration-150 ease-[var(--ease-out-soft)] hover:bg-muted/70 active:scale-95 disabled:opacity-50"
      {...repeat}
    >
      {children}
    </button>
  );
}

export function SessionSetStepper({
  label,
  value,
  disabled,
  inputMode,
  enterKeyHint,
  onChange,
  onStep,
}: {
  label: string;
  value: string;
  disabled: boolean;
  inputMode: "decimal" | "numeric";
  enterKeyHint: "next" | "done";
  onChange: (value: string) => void;
  onStep: (direction: -1 | 1) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="flex items-center gap-1.5">
        <StepButton
          label={`Меньше, ${label}`}
          disabled={disabled}
          onStep={() => onStep(-1)}
        >
          <Minus className="size-5" />
        </StepButton>
        <Input
          inputMode={inputMode}
          enterKeyHint={enterKeyHint}
          value={value}
          disabled={disabled}
          onFocus={(event) => {
            const target = event.currentTarget;
            requestAnimationFrame(() => {
              if (document.activeElement === target) {
                target.select();
              }
            });
          }}
          onChange={(event) =>
            onChange(
              inputMode === "numeric"
                ? sanitizeIntegerDraft(event.target.value)
                : sanitizeDecimalDraft(event.target.value),
            )
          }
          onKeyDown={handleNumericEnter}
          className="h-12 min-w-0 flex-1 px-2 text-center text-xl font-semibold tabular-nums"
          aria-label={label}
        />
        <StepButton
          label={`Больше, ${label}`}
          disabled={disabled}
          onStep={() => onStep(1)}
        >
          <Plus className="size-5" />
        </StepButton>
      </div>
    </div>
  );
}
