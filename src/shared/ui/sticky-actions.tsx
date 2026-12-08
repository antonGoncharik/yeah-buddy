import type { ReactNode, Ref } from "react";

import { cn } from "@/shared/lib/core";

export function StickyActions({
  children,
  className,
  withNav = true,
  overlay = true,
  ref,
}: {
  children: ReactNode;
  className?: string;
  withNav?: boolean;
  overlay?: boolean;
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={ref}
      className={cn(
        "app-sticky-actions pointer-events-none fixed inset-x-0 z-[20]",
        overlay &&
          (withNav
            ? "bottom-[calc(var(--app-sticky-nav,var(--app-bottom-nav-block))+var(--app-fixed-bottom))]"
            : "app-fixed-bottom bottom-[var(--app-fixed-bottom)]"),
        withNav ? "py-3" : "pt-3 pb-[max(1.25rem,var(--app-safe-bottom))]",
        className,
      )}
    >
      <div className="pointer-events-auto mx-auto flex w-full max-w-lg flex-col items-stretch gap-2 px-4 [&>a]:w-full [&>button]:w-full">
        {children}
      </div>
    </div>
  );
}
