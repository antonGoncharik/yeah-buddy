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
        "field-control flex field-sizing-content min-h-16 w-full rounded-lg border-2 border-input bg-input-bg px-2.5 py-2 text-base text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className,
      )}
    />
  );
}

export { Textarea };
