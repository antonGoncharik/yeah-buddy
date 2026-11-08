"use client";

import { packQrCaption } from "@/entities/nutrition";
import type { SharePackDetail } from "@/entities/share";
import { packBackHref } from "@/entities/share";
import { isTelegramMeUrl } from "@/entities/telegram";
import { cn } from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import { Button } from "@/shared/ui/button";
import { ScreenError, ScreenLoading } from "@/shared/ui/screen-status";
import { StickyActions } from "@/shared/ui/sticky-actions";
import { ShareQr } from "@/widgets/share";
import { PackMealPreview } from "./pack-meal-preview";
import { PackMealsPreview } from "./pack-meals-preview";
import { PackWorkoutsPreview } from "./pack-workouts-preview";
import { usePackDetailScreen } from "./use-pack-detail-screen";

export function PackDetailScreen({ token }: { token: string }) {
  const {
    pack,
    loading,
    error,
    busy,
    copied,
    from,
    ownLive,
    canApply,
    load,
    onApply,
    onShare,
    onRevoke,
  } = usePackDetailScreen(token);

  return (
    <div className="flex flex-col gap-4">
      <AppHeader
        title={pack?.title ?? "Ссылка"}
        backHref={packBackHref(from)}
      />

      <div
        className={cn(
          "flex flex-col gap-4 px-4",
          ownLive ? "pb-8" : "pb-[var(--app-field-scroll-pad)]",
        )}
      >
        {loading ? <ScreenLoading /> : null}

        {!loading && error && !pack ? (
          <ScreenError message={error} onRetry={() => void load()} />
        ) : null}

        {!loading && pack ? (
          <>
            <p className="animate-rise text-base text-muted-foreground">
              {packSubtitle(pack)}
            </p>

            {ownLive && pack.share_url && isTelegramMeUrl(pack.share_url) ? (
              <ShareQr
                url={pack.share_url}
                caption={packQrCaption(pack.kind)}
              />
            ) : null}

            {ownLive ? (
              <PackOwnerActions
                busy={busy}
                error={error}
                copied={copied}
                canApply={canApply}
                received={pack.received}
                onShare={() => void onShare()}
                onApply={() => void onApply()}
                onRevoke={() => void onRevoke()}
              />
            ) : null}

            {pack.kind === "meals" && pack.meals ? (
              <PackMealsPreview pack={pack} />
            ) : null}

            {pack.kind === "workouts" && pack.workouts ? (
              <PackWorkoutsPreview pack={pack} />
            ) : null}

            {pack.kind === "meal" && pack.meal ? (
              <PackMealPreview pack={pack} />
            ) : null}

            {!ownLive && pack.mine && pack.received ? (
              <Button
                variant="ghost"
                className="h-12 text-base"
                disabled={busy}
                onClick={() => void onRevoke()}
              >
                Убрать из списка
              </Button>
            ) : null}

            {ownLive ? null : error ? (
              <p className="text-base leading-snug text-destructive">{error}</p>
            ) : null}
          </>
        ) : null}
      </div>

      {!loading && pack && !ownLive && canApply ? (
        <StickyActions>
          <ApplyButton busy={busy} onApply={() => void onApply()} />
        </StickyActions>
      ) : null}
    </div>
  );
}

function PackOwnerActions({
  busy,
  error,
  copied,
  canApply,
  received,
  onShare,
  onApply,
  onRevoke,
}: {
  busy: boolean;
  error: string | null;
  copied: boolean;
  canApply: boolean;
  received: boolean;
  onShare: () => void;
  onApply: () => void;
  onRevoke: () => void;
}) {
  return (
    <div className="animate-rise flex flex-col gap-2">
      <Button className="h-14 text-lg" disabled={busy} onClick={onShare}>
        Поделиться
      </Button>
      {canApply ? (
        <ApplyButton busy={busy} onApply={onApply} variant="secondary" />
      ) : null}
      <Button
        variant="ghost"
        className="h-12 text-base"
        disabled={busy}
        onClick={onRevoke}
      >
        {received ? "Убрать из списка" : "Убрать ссылку"}
      </Button>
      {copied ? (
        <p className="animate-fade text-sm text-muted-foreground">
          Ссылка скопирована.
        </p>
      ) : null}
      {error ? (
        <p className="text-base leading-snug text-destructive">{error}</p>
      ) : null}
    </div>
  );
}

function ApplyButton({
  busy,
  onApply,
  variant = "default",
}: {
  busy: boolean;
  onApply: () => void;
  variant?: "default" | "secondary";
}) {
  return (
    <Button
      className="h-14 text-lg"
      variant={variant}
      disabled={busy}
      onClick={onApply}
    >
      {busy ? "Сохранение…" : "Поставить себе"}
    </Button>
  );
}

function packSubtitle(pack: SharePackDetail): string {
  if (pack.mine && !pack.received) {
    if (pack.kind === "meals") {
      return "Еда на день и цели по белкам, жирам и углеводам. Записи из дневника в ссылку не попадают.";
    }
    if (pack.kind === "workouts") {
      return "Список тренировок и план подходов. Твои рабочие веса в ссылку не попадают.";
    }
    return "Один приём. В чате сразу видно, что внутри. Записи из дневника в ссылку не попадают.";
  }
  const fromOwner = pack.owner_name ? `От ${pack.owner_name}. ` : "";
  if (pack.saved || pack.received) {
    if (pack.kind === "meals") {
      return `${fromOwner}Сохранено. Если поставить — еда на день и цели станут как в ссылке.`;
    }
    if (pack.kind === "workouts") {
      return `${fromOwner}Сохранено. Если поставить — программа тренировок станет как в ссылке.`;
    }
    return `${fromOwner}Сохранено. Если поставить — приём появится в «Ещё». Пустой слот сегодня подставится.`;
  }
  if (pack.kind === "meals") {
    return pack.hint
      ? `${fromOwner}${pack.hint}`
      : `${fromOwner}Еда на день. Можно поставить себе.`;
  }
  if (pack.kind === "workouts") {
    return pack.hint
      ? `${fromOwner}${pack.hint}`
      : `${fromOwner}Программа тренировок. Можно поставить себе.`;
  }
  return pack.hint
    ? `${fromOwner}${pack.hint}`
    : `${fromOwner}Один приём. Можно поставить себе.`;
}
