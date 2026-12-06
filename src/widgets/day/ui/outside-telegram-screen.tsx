import type { ReactNode } from "react";
import { landingProgramCards } from "@/entities/share";
import { isTelegramMeUrl } from "@/entities/telegram";
import { BrowserSignIn } from "@/features/browser-auth";
import {
  APP_NAME,
  cn,
  OPEN_VIA_BOT_COMPARE,
  OPEN_VIA_BOT_COMPARE_HERE,
  OPEN_VIA_BOT_COMPARE_NOTE,
  OPEN_VIA_BOT_COMPARE_TITLE,
  OPEN_VIA_BOT_COMPARE_USUAL,
  OPEN_VIA_BOT_CTA,
  OPEN_VIA_BOT_EYEBROW,
  OPEN_VIA_BOT_FAQ,
  OPEN_VIA_BOT_FAQ_TITLE,
  OPEN_VIA_BOT_FEATURES,
  OPEN_VIA_BOT_FEATURES_LEAD,
  OPEN_VIA_BOT_FEATURES_TITLE,
  OPEN_VIA_BOT_FINAL_LEAD,
  OPEN_VIA_BOT_FINAL_TITLE,
  OPEN_VIA_BOT_HERO,
  OPEN_VIA_BOT_LEAD,
  OPEN_VIA_BOT_NOTE,
  OPEN_VIA_BOT_POINTS,
  OPEN_VIA_BOT_POINTS_TITLE,
  OPEN_VIA_BOT_PRICING_BODY,
  OPEN_VIA_BOT_PRICING_TITLE,
  OPEN_VIA_BOT_QR_CAPTION,
  OPEN_VIA_BOT_STEPS,
  OPEN_VIA_BOT_STEPS_TITLE,
  PROGRAM_SHELF_LEAD,
  PROGRAM_SHELF_TITLE,
  PUBLIC_PROGRAMS_ALL_LINK,
} from "@/shared/lib/core";
import { buttonVariants } from "@/shared/ui/button";
import {
  BarbellDoodle,
  DumbbellDoodle,
  MealDayDoodle,
} from "@/shared/ui/doodles";
import { MarkBadge } from "@/shared/ui/mark-badge";
import { PublicSiteFooter } from "@/shared/ui/public-site-footer";
import { ShareQr } from "@/widgets/share/@x/day";
import { LandingPhoneScreenshots } from "./landing-phone-screenshots";

const POINT_ICONS = [
  <MealDayDoodle key="meal" />,
  <DumbbellDoodle key="workout" />,
  <BarbellDoodle key="program" />,
] as const;

function LandingSection({
  title,
  lead,
  children,
}: {
  title: string;
  lead?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-1.5 px-1">
        <h2 className="text-2xl font-bold tracking-[-0.025em] sm:text-3xl">
          {title}
        </h2>
        {lead ? (
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
            {lead}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function OpenInTelegramCta({
  openUrl,
  className,
}: {
  openUrl: string;
  className?: string;
}) {
  return (
    <a
      href={openUrl}
      className={cn(
        buttonVariants(),
        "h-14 w-full gap-2 rounded-2xl px-7 text-lg font-semibold shadow-sm",
        className,
      )}
    >
      <span>{OPEN_VIA_BOT_CTA}</span>
      <span aria-hidden className="text-base opacity-85">
        →
      </span>
    </a>
  );
}

export function OutsideTelegramScreen({
  openUrl,
  qrUrl = null,
}: {
  openUrl: string | null;
  qrUrl?: string | null;
}) {
  const showQr = qrUrl != null && isTelegramMeUrl(qrUrl);
  const programs = landingProgramCards().slice(0, 6);

  return (
    <div className="animate-rise flex w-full flex-col gap-16 md:gap-24">
      <nav
        aria-label="Навигация сайта"
        className="flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-2.5">
          <MarkBadge className="size-9 rounded-xl">
            <DumbbellDoodle className="h-3.5 w-6" />
          </MarkBadge>
          <span className="text-lg font-bold tracking-tight">{APP_NAME}</span>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="/p"
            className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
          >
            Программы
          </a>
          {openUrl ? (
            <a
              href={openUrl}
              className={cn(
                buttonVariants({ variant: "secondary" }),
                "h-10 rounded-full px-4 text-sm font-semibold",
              )}
            >
              {OPEN_VIA_BOT_CTA}
            </a>
          ) : null}
        </div>
      </nav>

      <header className="grid items-center gap-12 md:grid-cols-[1.08fr_0.92fr] md:gap-14">
        <div className="flex flex-col items-start">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1 text-xs font-semibold tracking-[0.08em] text-primary uppercase">
            <span
              className="size-2 rounded-full bg-primary motion-safe:animate-pulse"
              aria-hidden
            />
            {OPEN_VIA_BOT_EYEBROW}
          </p>
          <h1 className="mt-5 max-w-xl text-4xl leading-[1.04] font-bold tracking-[-0.04em] text-balance sm:text-5xl lg:text-[3.4rem]">
            {OPEN_VIA_BOT_HERO}
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted-foreground">
            {OPEN_VIA_BOT_LEAD}
          </p>
          <div className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
            {openUrl ? (
              <OpenInTelegramCta
                openUrl={openUrl}
                className="w-full sm:w-auto sm:min-w-64"
              />
            ) : null}
            <a
              href="/p"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-14 w-full rounded-2xl px-6 text-base font-semibold sm:w-auto",
              )}
            >
              Посмотреть программы
            </a>
          </div>
          <p className="mt-3.5 text-sm text-muted-foreground">
            {OPEN_VIA_BOT_NOTE}
          </p>
          <BrowserSignIn />
          {showQr && qrUrl ? (
            <div className="mt-6 hidden md:block">
              <ShareQr url={qrUrl} caption={OPEN_VIA_BOT_QR_CAPTION} compact />
            </div>
          ) : null}
        </div>
        <LandingPhoneScreenshots />
      </header>

      <LandingSection title={OPEN_VIA_BOT_POINTS_TITLE}>
        <ul className="grid gap-3.5 md:grid-cols-3">
          {OPEN_VIA_BOT_POINTS.map((point, index) => (
            <li
              key={point.title}
              className="card-surface flex flex-col p-5 text-left"
            >
              <MarkBadge>{POINT_ICONS[index]}</MarkBadge>
              <h3 className="mt-4 text-lg font-semibold tracking-tight">
                {point.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {point.body}
              </p>
            </li>
          ))}
        </ul>
      </LandingSection>

      <LandingSection title={OPEN_VIA_BOT_COMPARE_TITLE}>
        <div className="card-surface overflow-hidden p-0">
          <div className="grid grid-cols-2 border-b border-border/45 bg-muted/45 text-xs font-semibold tracking-wide uppercase">
            <p className="px-4 py-3.5 text-muted-foreground sm:px-6">
              {OPEN_VIA_BOT_COMPARE_USUAL}
            </p>
            <p className="bg-primary/[0.06] px-4 py-3.5 text-primary sm:px-6">
              {OPEN_VIA_BOT_COMPARE_HERE}
            </p>
          </div>
          <ul className="divide-y divide-border/35">
            {OPEN_VIA_BOT_COMPARE.map((row) => (
              <li
                key={row.usual}
                className="grid grid-cols-2 text-sm leading-relaxed sm:text-base"
              >
                <p className="px-4 py-3.5 text-muted-foreground sm:px-6">
                  {row.usual}
                </p>
                <p className="bg-primary/[0.04] px-4 py-3.5 font-medium text-foreground sm:px-6">
                  {row.here}
                </p>
              </li>
            ))}
          </ul>
        </div>
        <p className="px-1 text-sm leading-relaxed text-muted-foreground">
          {OPEN_VIA_BOT_COMPARE_NOTE}
        </p>
      </LandingSection>

      <LandingSection
        title={OPEN_VIA_BOT_FEATURES_TITLE}
        lead={OPEN_VIA_BOT_FEATURES_LEAD}
      >
        <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {OPEN_VIA_BOT_FEATURES.map((item, index) => (
            <li
              key={item.title}
              className="card-surface flex flex-col gap-2.5 p-5 text-left"
            >
              <span className="font-num inline-flex w-fit rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                0{index + 1}
              </span>
              <h3 className="text-base font-semibold tracking-tight">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {item.body}
              </p>
            </li>
          ))}
        </ul>
      </LandingSection>

      <section className="overflow-hidden rounded-[2rem] bg-[oklch(0.17_0.024_46)] px-6 py-8 text-[oklch(0.97_0.01_85)] shadow-[0_24px_60px_-20px_oklch(0.15_0.03_45/40%)] ring-1 ring-inset ring-white/10 sm:px-9 sm:py-11">
        <div className="grid gap-8 md:grid-cols-[0.82fr_1.18fr] md:gap-14">
          <div className="flex flex-col justify-between gap-4">
            <div>
              <p className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-[0.12em] text-[oklch(0.82_0.11_55)] uppercase">
                Без лишнего ритуала
              </p>
              <h2 className="mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
                {OPEN_VIA_BOT_STEPS_TITLE}
              </h2>
            </div>
          </div>
          <ol className="divide-y divide-white/10">
            {OPEN_VIA_BOT_STEPS.map((step, index) => (
              <li
                key={step.title}
                className="flex gap-4 py-4 first:pt-0 last:pb-0"
              >
                <span className="font-num mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-[oklch(0.82_0.11_55)]">
                  0{index + 1}
                </span>
                <div>
                  <h3 className="text-base font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-white/68">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <LandingSection title={PROGRAM_SHELF_TITLE} lead={PROGRAM_SHELF_LEAD}>
        <ul className="grid gap-3.5 md:grid-cols-3">
          {programs.map((program) => (
            <li key={program.id}>
              <a
                href={program.path}
                className="card-surface group flex h-full min-h-44 flex-col p-5 text-left transition-transform duration-200 ease-[var(--ease-out-soft)] hover:-translate-y-1"
              >
                <span className="inline-flex w-fit rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-primary uppercase">
                  Готовая программа
                </span>
                <h3 className="mt-3.5 text-xl font-bold tracking-tight">
                  {program.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {program.summary}
                </p>
                <span className="mt-auto pt-5 text-sm font-semibold text-primary">
                  Посмотреть{" "}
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
        <div>
          <a
            href="/p"
            className="inline-flex items-center gap-1.5 rounded-full bg-muted/70 px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
          >
            <span>{PUBLIC_PROGRAMS_ALL_LINK}</span>
            <span aria-hidden>→</span>
          </a>
        </div>
      </LandingSection>

      <section className="card-surface flex flex-col gap-2 p-6 sm:p-7">
        <span className="inline-flex w-fit rounded-full bg-primary/12 px-3 py-0.5 text-xs font-semibold text-primary">
          Доступ
        </span>
        <h2 className="mt-1 text-2xl font-bold tracking-tight">
          {OPEN_VIA_BOT_PRICING_TITLE}
        </h2>
        <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">
          {OPEN_VIA_BOT_PRICING_BODY}
        </p>
      </section>

      <LandingSection title={OPEN_VIA_BOT_FAQ_TITLE}>
        <div className="card-surface divide-y divide-border/35 px-5 py-1 sm:px-6">
          {OPEN_VIA_BOT_FAQ.map((item) => (
            <details key={item.question} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-semibold">
                <span>{item.question}</span>
                <span
                  aria-hidden
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted/75 text-lg font-normal text-muted-foreground transition-transform duration-200 group-open:rotate-45 group-open:bg-primary/12 group-open:text-primary"
                >
                  +
                </span>
              </summary>
              <p className="max-w-2xl pb-4 text-sm leading-relaxed text-muted-foreground">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </LandingSection>

      <section className="relative overflow-hidden rounded-[2rem] bg-primary px-6 py-9 text-center text-primary-foreground shadow-[0_24px_56px_-18px_color-mix(in_oklch,var(--primary)_45%,transparent)] ring-1 ring-inset ring-white/20 sm:px-10 sm:py-12">
        <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          {OPEN_VIA_BOT_FINAL_TITLE}
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-base leading-relaxed text-primary-foreground/82">
          {OPEN_VIA_BOT_FINAL_LEAD}
        </p>
        {openUrl ? (
          <OpenInTelegramCta
            openUrl={openUrl}
            className="mt-7 w-full bg-card text-foreground hover:bg-card/92 sm:w-auto sm:min-w-64"
          />
        ) : null}
      </section>

      <PublicSiteFooter />
    </div>
  );
}
