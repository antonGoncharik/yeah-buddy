import type { PublicProgramId } from "@/entities/share";
import { featuredProgramPreset, featuredProgramView } from "@/entities/share";
import { isTelegramMeUrl } from "@/entities/telegram";
import {
  APP_NAME,
  cn,
  PROGRAM_PAGE_BACK,
  PROGRAM_PAGE_CTA,
  PROGRAM_PAGE_PROMISE,
  PROGRAM_QR_CAPTION,
} from "@/shared/lib/core";
import { buttonVariants } from "@/shared/ui/button";
import { PublicSiteFooter } from "@/shared/ui/public-site-footer";
import { ShareQr } from "@/widgets/share";
import { ProgramMusclePreview } from "@/widgets/workout";

export function PublicProgramScreen({
  id,
  openUrl,
  qrUrl = null,
}: {
  id: PublicProgramId;
  openUrl: string | null;
  qrUrl?: string | null;
}) {
  const preset = featuredProgramPreset(id);
  const program = featuredProgramView(preset, {
    share_url: openUrl,
    applied: false,
  });
  const showQr = qrUrl != null && isTelegramMeUrl(qrUrl);

  return (
    <div className="animate-rise flex w-full flex-col items-center gap-6">
      <a
        href="/"
        className="inline-flex self-start rounded-full bg-muted/70 px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        {PROGRAM_PAGE_BACK}
      </a>

      <header className="flex w-full flex-col gap-2.5 text-left">
        <span className="inline-flex w-fit rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
          {APP_NAME}
        </span>
        <h1 className="text-3xl font-bold tracking-tight">{program.name}</h1>
        <p className="text-base leading-relaxed text-muted-foreground">
          {program.hint}
        </p>
        <p className="text-base leading-relaxed">{PROGRAM_PAGE_PROMISE}</p>
      </header>

      <div className="flex w-full flex-col gap-3">
        {program.days.map((day) => (
          <section
            key={day.name}
            className="card-surface flex flex-col gap-1.5 px-4 py-4"
          >
            <h2 className="text-lg font-semibold tracking-tight">{day.name}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {day.exercises}
            </p>
          </section>
        ))}

        <ProgramMusclePreview presetId={preset.id} />
        {program.weeks ? (
          <div className="surface-inset px-3.5 py-2.5 text-sm text-muted-foreground">
            Недели:{" "}
            <span className="font-medium text-foreground">
              {program.weeks.join(" → ")}
            </span>
          </div>
        ) : null}
      </div>

      {openUrl ? (
        <a
          href={openUrl}
          className={cn(
            buttonVariants(),
            "h-14 w-full rounded-2xl text-lg font-semibold",
          )}
        >
          {PROGRAM_PAGE_CTA}
        </a>
      ) : null}

      {showQr && qrUrl ? (
        <ShareQr url={qrUrl} caption={PROGRAM_QR_CAPTION} compact />
      ) : null}

      <PublicSiteFooter />
    </div>
  );
}
