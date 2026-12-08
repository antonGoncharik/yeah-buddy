import Link from "next/link";
import type { ReactNode } from "react";
import { PROGRAM_PAGE_BACK } from "@/shared/lib/core";
import { PublicSiteFooter } from "@/shared/ui/public-site-footer";

export function LegalDocument({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="app-viewport-min overflow-y-auto px-6 pt-[var(--app-safe-top)] pb-[var(--app-safe-bottom)]">
      <article className="mx-auto w-full max-w-2xl py-10 prose prose-neutral dark:prose-invert">
        <Link
          href="/"
          className="not-prose text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          {PROGRAM_PAGE_BACK}
        </Link>
        <h1 className="not-prose mt-6 text-3xl font-semibold">{title}</h1>
        {children}
        <div className="not-prose mt-10">
          <PublicSiteFooter />
        </div>
      </article>
    </main>
  );
}
