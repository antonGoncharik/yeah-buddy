"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { formatIsoDate } from "@/entities/day";
import { shareOrCopyLink } from "@/entities/share";
import { LOAD_FAILED } from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { AppHeader } from "@/shared/ui/app-header";
import { Button, buttonVariants } from "@/shared/ui/button";
import { useConfirm } from "@/shared/ui/confirm-provider";
import { NavRow } from "@/shared/ui/nav-row";
import { ScreenError, ScreenLoading } from "@/shared/ui/screen-status";
import { SectionHeading } from "@/shared/ui/section-heading";
import { StickyActions } from "@/shared/ui/sticky-actions";

interface GrantRowView {
  id: string;
  expires_at: string;
  claimed: boolean;
  person: string | null;
}

interface GrantPersonView {
  id: string;
  expires_at: string;
  person: string;
}

interface GrantLinkHome {
  outgoing: GrantRowView[];
  athletes: GrantPersonView[];
}

export function GrantShareScreen({
  title,
  lead,
  shareIdleLabel,
  revokeMessage,
  personHref,
  load,
  issue,
  renew,
  revoke,
}: {
  title: string;
  lead: string;
  shareIdleLabel: string;
  revokeMessage: string;
  personHref: (id: string) => string;
  load: () => Promise<GrantLinkHome>;
  issue: () => Promise<{ url: string; text: string }>;
  renew: (id: string) => Promise<unknown>;
  revoke: (id: string) => Promise<unknown>;
}) {
  const confirm = useConfirm();
  const [home, setHome] = useState<GrantLinkHome | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setHome(await load());
  }, [load]);

  const loadScreen = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await reload();
    } catch (caught) {
      setHome(null);
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setLoading(false);
    }
  }, [reload]);

  useEffect(() => {
    void loadScreen();
  }, [loadScreen]);

  async function onShare() {
    setBusy(true);
    setError(null);
    setNote(null);
    haptic("tap");
    try {
      const issued = await issue();
      try {
        const result = await shareOrCopyLink(issued.url, issued.text);
        if (result === "copied") {
          setNote("Ссылка скопирована.");
        } else if (result === "shared") {
          setNote("Ссылка готова.");
        }
      } catch {
        setNote("Ссылка есть. Отсюда не отправилась — нажми ещё раз.");
      }
      await reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setBusy(false);
    }
  }

  async function onRenew(grant: GrantRowView) {
    setError(null);
    setNote(null);
    try {
      await renew(grant.id);
      setNote("Продлено на 30 дней.");
      await reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    }
  }

  async function onRevoke(grant: GrantRowView) {
    const ok = await confirm({
      message: revokeMessage,
      confirmLabel: "Закрыть",
      cancelLabel: "Оставить",
      destructive: true,
    });
    if (!ok) {
      return;
    }

    setError(null);
    setNote(null);
    try {
      await revoke(grant.id);
      await reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    }
  }

  const waiting = home?.outgoing.some((grant) => !grant.claimed) === true;

  return (
    <div className="flex flex-col gap-4">
      <AppHeader title={title} subtitle="Только чтение" backHref="/settings" />

      <div className="flex flex-col gap-6 px-4 pb-36">
        {loading ? <ScreenLoading /> : null}
        {!loading && error && !home ? (
          <ScreenError message={error} onRetry={() => void loadScreen()} />
        ) : null}

        {!loading && home ? (
          <>
            <p className="text-base leading-relaxed text-muted-foreground">
              {lead}
            </p>

            {home.outgoing.length > 0 ? (
              <section className="flex flex-col gap-2">
                <SectionHeading title="Кому открыт" />
                <div className="card-surface flex flex-col divide-y divide-border/70 px-5">
                  {home.outgoing.map((grant) => (
                    <GrantRow
                      key={grant.id}
                      grant={grant}
                      href={personHref(grant.id)}
                      onRenew={() => void onRenew(grant)}
                      onRevoke={() => void onRevoke(grant)}
                    />
                  ))}
                </div>
              </section>
            ) : null}

            {home.athletes.length > 0 ? (
              <section className="flex flex-col gap-2">
                <SectionHeading title="Подопечные" />
                <div className="card-surface divide-y divide-border/70 px-5 py-2">
                  {home.athletes.map((athlete) => (
                    <NavRow
                      key={athlete.id}
                      href={personHref(athlete.id)}
                      title={athlete.person}
                      hint={`до ${untilLabel(athlete.expires_at)}`}
                    />
                  ))}
                </div>
              </section>
            ) : null}

            {note ? (
              <p className="animate-fade text-sm text-muted-foreground">
                {note}
              </p>
            ) : null}
            {error ? (
              <p className="text-base leading-snug text-destructive">{error}</p>
            ) : null}
          </>
        ) : null}
      </div>

      {!loading && home ? (
        <StickyActions>
          <Button
            className="h-14 w-full text-lg"
            disabled={busy}
            onClick={() => void onShare()}
          >
            {waiting ? "Отправить ещё раз" : shareIdleLabel}
          </Button>
        </StickyActions>
      ) : null}
    </div>
  );
}

function GrantRow({
  grant,
  href,
  onRenew,
  onRevoke,
}: {
  grant: GrantRowView;
  href: string;
  onRenew: () => void;
  onRevoke: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="truncate text-lg font-medium">
          {grant.person ?? "Ещё не открыл"}
        </p>
        <p className="shrink-0 text-sm text-muted-foreground">
          до {untilLabel(grant.expires_at)}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={onRenew}>
          Продлить
        </Button>
        <Button variant="destructive" onClick={onRevoke}>
          Закрыть
        </Button>
        <Link href={href} className={buttonVariants({ variant: "ghost" })}>
          Как увидит
        </Link>
      </div>
    </div>
  );
}

function untilLabel(iso: string): string {
  const date = iso.slice(0, 10);
  return formatIsoDate(date, "d MMMM");
}
