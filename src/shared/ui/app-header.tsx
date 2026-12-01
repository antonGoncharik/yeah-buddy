import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/core";
import { AppHeaderBack } from "@/shared/ui/app-header-back";

export function AppHeader({
  title,
  subtitle,
  backHref,
  onBack,
  mark,
  trailing,
  onTitleClick,
  titleExpanded = false,
  className,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  onBack?: () => void;
  mark?: ReactNode;
  trailing?: ReactNode;
  onTitleClick?: () => void;
  titleExpanded?: boolean;
  className?: string;
}) {
  const headingClass = "truncate text-2xl font-bold tracking-[-0.025em]";

  return (
    <header
      className={cn(
        "screen-pad-x flex w-full items-center gap-2 py-3.5",
        className,
      )}
    >
      {backHref != null || onBack != null ? (
        <AppHeaderBack href={backHref} onBack={onBack} />
      ) : null}
      <div className="min-w-0 flex-1">
        {onTitleClick ? (
          <h1>
            <button
              type="button"
              className="-ml-2 flex max-w-full items-center gap-1.5 rounded-xl px-2 py-1 text-left transition-[background-color,transform] duration-200 ease-[var(--ease-out-soft)] hover:bg-muted/70 active:scale-[0.98]"
              aria-haspopup="dialog"
              aria-expanded={titleExpanded}
              aria-label={`Выбрать день, ${title}`}
              onClick={onTitleClick}
            >
              <span className={`min-w-0 ${headingClass}`}>{title}</span>
              <ChevronDown
                className={cn(
                  "size-4.5 shrink-0 text-muted-foreground transition-transform duration-200 ease-[var(--ease-out-soft)]",
                  titleExpanded && "rotate-180",
                )}
              />
              {mark}
            </button>
          </h1>
        ) : mark ? (
          <div className="flex min-w-0 items-center gap-1.5">
            <h1 className={headingClass}>{title}</h1>
            {mark}
          </div>
        ) : (
          <h1 className={headingClass}>{title}</h1>
        )}
        {subtitle ? (
          <p className="mt-0.5 truncate text-sm text-muted-foreground">
            {subtitle}
          </p>
        ) : null}
      </div>
      {trailing ? (
        <div className="ml-auto flex shrink-0 items-center gap-1">
          {trailing}
        </div>
      ) : null}
    </header>
  );
}
