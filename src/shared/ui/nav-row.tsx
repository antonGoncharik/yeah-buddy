import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/shared/lib/core";
import { MarkBadge } from "@/shared/ui/mark-badge";

interface NavRowBase {
  title: string;
  hint?: ReactNode;
  detail?: string;
  icon?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

type NavRowProps =
  | (NavRowBase & { href: string; onClick?: undefined; busy?: undefined })
  | (NavRowBase & { href?: undefined; onClick: () => void; busy?: boolean });

export function NavRow(props: NavRowProps) {
  const className = cn(
    "group flex w-full items-center gap-3 py-3 text-left transition-colors duration-200 ease-[var(--ease-out-soft)] hover:text-foreground active:opacity-80",
    props.busy && "pointer-events-none opacity-60",
    props.className,
  );
  const body = (
    <>
      {props.icon ? (
        <MarkBadge className="size-9 rounded-xl">{props.icon}</MarkBadge>
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate text-base font-semibold tracking-[-0.01em]">
            {props.title}
          </span>
          {props.detail ? (
            <span className="shrink-0 text-sm font-medium tabular-nums text-muted-foreground">
              {props.detail}
            </span>
          ) : null}
        </span>
        {props.hint ? (
          <span className="mt-0.5 line-clamp-2 text-xs leading-snug text-muted-foreground">
            {props.hint}
          </span>
        ) : null}
      </span>
      <ChevronRight
        className="size-4.5 shrink-0 text-muted-foreground/70 transition-transform duration-200 group-hover:translate-x-0.5"
        aria-hidden
      />
    </>
  );

  if (props.href) {
    return (
      <Link href={props.href} className={className} style={props.style}>
        {body}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={className}
      style={props.style}
      disabled={props.busy}
      onClick={props.onClick}
    >
      {body}
    </button>
  );
}
