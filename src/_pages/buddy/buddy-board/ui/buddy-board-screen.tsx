"use client";

import { useCallback, useEffect, useState } from "react";
import type { BuddyTodayBoard } from "@/entities/buddy";
import { readBuddyBoard } from "@/entities/buddy";
import { formatIsoDate } from "@/entities/day";
import { mutateJson } from "@/shared/api";
import { cn, LOAD_FAILED } from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import { ScreenError, ScreenLoading } from "@/shared/ui/screen-status";

const REFRESH_MS = 30_000;

export function BuddyBoardScreen({ grantId }: { grantId: string }) {
  const [board, setBoard] = useState<BuddyTodayBoard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const next = readBuddyBoard(await mutateJson(`/api/buddy/${grantId}`));
      if (!next) {
        throw new Error(LOAD_FAILED);
      }
      setBoard(next);
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setLoading(false);
    }
  }, [grantId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void load();
      }
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  return (
    <div className="flex flex-col gap-4">
      <AppHeader
        title={board?.athlete_name ?? "День друга"}
        subtitle={
          board
            ? `Только сегодня · до ${formatIsoDate(board.expires_at.slice(0, 10), "d MMMM")}`
            : "Без веса и цифр"
        }
        backHref="/settings/buddy"
      />

      <div className="screen-pad-x flex flex-col gap-4 pb-8">
        {loading && !board ? <ScreenLoading /> : null}
        {!loading && error && !board ? (
          <ScreenError message={error} onRetry={() => void load()} />
        ) : null}

        {board ? (
          <section className="card-surface flex flex-col gap-3.5 px-4 py-4">
            <p className="text-xs font-medium tracking-tight text-muted-foreground">
              {formatIsoDate(board.date, "d MMMM")}
            </p>
            <div className="divide-y divide-border/35">
              <StatusRow
                label="Еда"
                ok={board.food_logged}
                okText="Записал"
                noText="Пока пусто"
              />
              <StatusRow
                label="Белок"
                ok={board.protein_ok}
                okText="В цели"
                noText="Ещё нет"
              />
              <div className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-base font-medium">Зал</span>
                <span className="rounded-full bg-muted/80 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  {board.gym.label}
                </span>
              </div>
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}

function StatusRow({
  label,
  ok,
  okText,
  noText,
}: {
  label: string;
  ok: boolean;
  okText: string;
  noText: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <span className="text-base font-medium">{label}</span>
      <span
        className={cn(
          "rounded-full px-2.5 py-0.5 text-xs font-semibold",
          ok
            ? "bg-primary/14 text-primary"
            : "bg-muted/80 text-muted-foreground",
        )}
      >
        {ok ? okText : noText}
      </span>
    </div>
  );
}
