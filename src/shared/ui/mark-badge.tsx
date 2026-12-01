import type { ReactNode } from "react";

import { cn } from "@/shared/lib/core";

export function MarkBadge({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/15",
        className,
      )}
    >
      {children}
    </span>
  );
}
