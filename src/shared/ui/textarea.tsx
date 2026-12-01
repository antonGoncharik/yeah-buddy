import type * as React from "react";
import { cn } from "@/shared/lib/core";
import { revealField } from "@/shared/lib/form";

function Textarea({
  className,
  onFocus,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      {...props}
      onFocus={(event) => {
        onFocus?.(event);
        revealField(event.currentTarget);
      }}
      className={cn(
        "field-control flex field-sizing-content min-h-16 w-full rounded-2xl border border-border/65 bg-muted/50 px-3.5 py-2.5 text-base text-foreground shadow-[inset_0_1px_2px_oklch(0.2_0.02_50/4%)] transition-[background-color,border-color,box-shadow] duration-200 outline-none placeholder:text-muted-foreground/80 focus-visible:border-primary/45 focus-visible:bg-card focus-visible:ring-3 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className,
      )}
    />
  );
}

export { Textarea };
