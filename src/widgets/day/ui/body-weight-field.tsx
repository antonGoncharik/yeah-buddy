"use client";

import { useEffect, useRef, useState } from "react";
import { formatBodyWeight, parseBodyWeight } from "@/entities/day";
import { parseDecimal } from "@/entities/workout";
import { cn } from "@/shared/lib/core";
import { FIELD_ERROR_CLASS, sanitizeDecimalDraft } from "@/shared/lib/form";
import { haptic } from "@/shared/lib/telegram";
import { Input } from "@/shared/ui/input";

export function BodyWeightField({
  value,
  placeholder,
  readOnly = false,
  disabled = false,
  onSave,
  unit = "кг",
  ariaLabel = "Вес тела",
  invalidHint = "Вес от 20 до 400 кг.",
  align = "end",
  format = formatBodyWeight,
  parse = parseBodyWeight,
}: {
  value: number | null;
  placeholder?: number | null;
  readOnly?: boolean;
  disabled?: boolean;
  onSave?: (value: number | null) => Promise<void>;
  unit?: string;
  ariaLabel?: string;
  invalidHint?: string;
  align?: "start" | "end";
  format?: (value: number) => string;
  parse?: (value: number | null) => number | null;
}) {
  const [draft, setDraft] = useState(() =>
    value == null ? "" : format(value),
  );
  const [invalid, setInvalid] = useState(false);
  const focusedRef = useRef(false);

  useEffect(() => {
    if (focusedRef.current) {
      return;
    }
    setDraft(value == null ? "" : format(value));
    setInvalid(false);
  }, [format, value]);

  if (readOnly || !onSave) {
    if (value == null) {
      return (
        <p className="font-num text-xl font-semibold text-muted-foreground">
          —
        </p>
      );
    }

    return (
      <p className="font-num text-xl font-bold">
        {format(value)}
        <span className="ml-1 font-sans text-sm font-medium text-muted-foreground">
          {unit}
        </span>
      </p>
    );
  }

  async function commit() {
    if (!onSave || disabled) {
      return;
    }

    const trimmed = draft.trim();
    if (trimmed === "") {
      if (value == null) {
        return;
      }
      haptic("commit");
      void onSave(null);
      return;
    }

    const parsed = parse(parseDecimal(trimmed));
    if (parsed == null) {
      haptic("warn");
      setInvalid(true);
      return;
    }

    setInvalid(false);
    if (parsed === value) {
      setDraft(format(parsed));
      return;
    }

    setDraft(format(parsed));
    haptic("commit");
    void onSave(parsed);
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-1",
        align === "start" ? "items-start" : "items-end",
      )}
    >
      <div
        className={cn(
          "flex items-baseline gap-1",
          align === "start" ? "justify-start" : "justify-end",
        )}
      >
        <Input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-label={ariaLabel}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          value={draft}
          placeholder={placeholder != null ? format(placeholder) : "—"}
          onFocus={() => {
            focusedRef.current = true;
          }}
          onChange={(event) => {
            setDraft(sanitizeDecimalDraft(event.target.value));
            setInvalid(false);
          }}
          onBlur={() => {
            focusedRef.current = false;
            void commit();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.currentTarget.blur();
            }
          }}
          className={cn(
            "h-9 w-[4.75rem] rounded-xl px-2.5 text-lg font-bold md:text-lg",
            align === "start" ? "text-left" : "text-right",
          )}
        />
        <span className="text-sm font-medium text-muted-foreground">
          {unit}
        </span>
      </div>
      {value == null && placeholder != null && draft.trim() === "" ? (
        <button
          type="button"
          className="font-num inline-flex min-h-8 items-center rounded-lg bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/16 disabled:opacity-50"
          disabled={disabled}
          onClick={() => {
            const parsed = parse(placeholder);
            if (parsed == null || !onSave) {
              return;
            }
            setDraft(format(parsed));
            setInvalid(false);
            haptic("commit");
            void onSave(parsed);
          }}
        >
          Было {format(placeholder)}
        </button>
      ) : null}
      {invalid ? <p className={FIELD_ERROR_CLASS}>{invalidHint}</p> : null}
    </div>
  );
}
