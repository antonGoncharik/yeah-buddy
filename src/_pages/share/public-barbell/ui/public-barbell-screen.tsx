import { publicBarbellCard } from "@/entities/share";
import { isTelegramMeUrl } from "@/entities/telegram";
import {
  APP_NAME,
  BARBELL_PAGE_BACK,
  BARBELL_PLAY_CTA,
  BARBELL_PUBLIC_LEAD,
  BARBELL_PUBLIC_POINTS,
  BARBELL_QR_CAPTION,
  cn,
} from "@/shared/lib/core";
import { buttonVariants } from "@/shared/ui/button";
import { BarbellDoodle } from "@/shared/ui/doodles";
import { MarkBadge } from "@/shared/ui/mark-badge";
import { ShareQr } from "@/widgets/share";

export function PublicBarbellScreen({ openUrl }: { openUrl: string | null }) {
  const card = publicBarbellCard();
  const showQr = openUrl != null && isTelegramMeUrl(openUrl);

  return (
    <div className="animate-rise flex w-full flex-col items-center gap-6">
      <a
        href="/"
        className="inline-flex self-start rounded-full bg-muted/70 px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        {BARBELL_PAGE_BACK}
      </a>

      <header className="flex w-full flex-col items-center gap-3 text-center">
        <MarkBadge className="size-14 rounded-2xl">
          <BarbellDoodle />
        </MarkBadge>
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
          {APP_NAME}
        </span>
        <h1 className="text-3xl font-bold tracking-tight">{card.name}</h1>
        <p className="text-base leading-relaxed text-muted-foreground">
          {BARBELL_PUBLIC_LEAD}
        </p>
      </header>

      <ul className="card-surface w-full divide-y divide-border/35 px-4 py-1 text-left">
        {BARBELL_PUBLIC_POINTS.map((point) => (
          <li key={point.title} className="py-3">
            <span className="block text-base font-semibold">{point.title}</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">
              {point.body}
            </span>
          </li>
        ))}
      </ul>

      {openUrl ? (
        <a
          href={openUrl}
          className={cn(
            buttonVariants(),
            "h-14 w-full rounded-2xl text-lg font-semibold",
          )}
        >
          {BARBELL_PLAY_CTA}
        </a>
      ) : null}

      {showQr && openUrl ? (
        <ShareQr url={openUrl} caption={BARBELL_QR_CAPTION} compact />
      ) : null}
    </div>
  );
}
