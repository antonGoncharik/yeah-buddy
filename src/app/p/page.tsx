import type { Metadata } from "next";
import Link from "next/link";
import { publicProgramCards } from "@/entities/share";
import {
  APP_NAME,
  APP_TITLE,
  PROGRAM_PAGE_BACK,
  PUBLIC_PROGRAMS_INDEX_LEAD,
  PUBLIC_PROGRAMS_INDEX_TITLE,
} from "@/shared/lib/core";
import { breadcrumbJsonLd } from "@/shared/lib/seo";
import { PublicSiteFooter } from "@/shared/ui/public-site-footer";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: { absolute: `${PUBLIC_PROGRAMS_INDEX_TITLE} — ${APP_NAME}` },
  description: PUBLIC_PROGRAMS_INDEX_LEAD,
  alternates: { canonical: "/p" },
  openGraph: {
    title: `${PUBLIC_PROGRAMS_INDEX_TITLE} — ${APP_TITLE}`,
    description: PUBLIC_PROGRAMS_INDEX_LEAD,
    url: "/p",
  },
};

export default function PublicProgramsIndexPage() {
  const programs = publicProgramCards();
  const jsonLd = breadcrumbJsonLd([
    { name: "Главная", path: "/" },
    { name: PUBLIC_PROGRAMS_INDEX_TITLE, path: "/p" },
  ]);

  return (
    <main className="app-viewport-min flex flex-col items-center overflow-y-auto px-6 pt-[var(--app-safe-top)] pb-[var(--app-safe-bottom)]">
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      <div className="my-auto w-full max-w-3xl py-10 sm:py-14">
        <div className="animate-rise flex flex-col gap-8">
          <Link
            href="/"
            className="inline-flex w-fit items-center rounded-full bg-muted/70 px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {PROGRAM_PAGE_BACK}
          </Link>
          <header>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {PUBLIC_PROGRAMS_INDEX_TITLE}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              {PUBLIC_PROGRAMS_INDEX_LEAD}
            </p>
          </header>
          <ul className="grid gap-3.5 sm:grid-cols-2">
            {programs.map((program) => (
              <li key={program.id}>
                <a
                  href={program.path}
                  className="card-surface group flex h-full flex-col p-5 text-left transition-transform duration-200 ease-[var(--ease-out-soft)] hover:-translate-y-1"
                >
                  <span className="inline-flex w-fit rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-primary uppercase">
                    Готовая программа
                  </span>
                  <h2 className="mt-3 text-xl font-bold tracking-tight">
                    {program.name}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {program.summary}
                  </p>
                  <span className="mt-auto pt-4 text-sm font-semibold text-primary">
                    Открыть{" "}
                    <span
                      aria-hidden
                      className="inline-block transition-transform group-hover:translate-x-0.5"
                    >
                      →
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <PublicSiteFooter />
        </div>
      </div>
    </main>
  );
}
