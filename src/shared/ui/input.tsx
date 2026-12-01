import { Input as InputPrimitive } from "@base-ui/react/input";
import type * as React from "react";
import { cn } from "@/shared/lib/core";
import { revealField } from "@/shared/lib/form";

function Input({
  className,
  type,
  inputMode,
  enterKeyHint,
  autoComplete,
  onFocus,
  ...props
}: React.ComponentProps<"input">) {
  const numeric = inputMode === "decimal" || inputMode === "numeric";

  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      inputMode={inputMode}
      enterKeyHint={enterKeyHint ?? (numeric ? "done" : undefined)}
      autoComplete={autoComplete ?? (numeric ? "off" : undefined)}
      {...props}
      onFocus={(event) => {
        onFocus?.(event);
        revealField(event.currentTarget);
      }}
      className={cn(
        "field-control h-8 w-full min-w-0 scroll-mb-[var(--app-field-scroll-pad)] rounded-2xl border border-border/65 bg-muted/50 px-3 text-base text-foreground shadow-[inset_0_1px_2px_oklch(0.2_0.02_50/4%)] transition-[background-color,border-color,box-shadow] duration-200 outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground/80 focus-visible:border-primary/45 focus-visible:bg-card focus-visible:ring-3 focus-visible:ring-ring/20 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        numeric && "font-num",
        className,
      )}
    />
  );
}

export { Input };
