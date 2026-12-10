"use client";

import Link from "next/link";
import { nutritionHistoryHref } from "@/entities/day";
import { cn } from "@/shared/lib/core";
import { buttonVariants } from "@/shared/ui/button";

const linkClass = cn(
  buttonVariants({ variant: "outline", size: "touch" }),
  "h-auto rounded-2xl border-border/65 bg-card/85 whitespace-normal px-2 py-2.5 text-center text-sm font-medium leading-tight",
);

export function TodayDiaryLinks({ className }: { className?: string }) {
  return (
    <nav
      className={cn("grid grid-cols-3 gap-2", className)}
      aria-label="Дневник"
    >
      <Link href="/today/week" className={linkClass}>
        Неделя
      </Link>
      <Link href={nutritionHistoryHref()} className={linkClass}>
        История еды
      </Link>
      <Link href="/progress/ask?from=today" className={linkClass}>
        Спросить
      </Link>
    </nav>
  );
}
