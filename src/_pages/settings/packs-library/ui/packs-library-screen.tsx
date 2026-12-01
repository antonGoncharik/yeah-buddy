"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { readNamedMeals } from "@/entities/day";
import type { NamedMealHint } from "@/entities/nutrition";
import { getMealLabel } from "@/entities/nutrition";
import type { SharePackSummary } from "@/entities/share";
import {
  packPath,
  readSharePackPayload,
  readSharePacksPayload,
  removePackFromListCache,
} from "@/entities/share";
import { PACKS_LABEL } from "@/entities/workout";
import { cachedGet, mutateJson, postJson } from "@/shared/api";
import {
  LOAD_FAILED,
  PACK_REMOVE_LINK,
  PACK_REMOVE_SAVED,
  useFirstLoad,
} from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { AppHeader } from "@/shared/ui/app-header";
import { useConfirm } from "@/shared/ui/confirm-provider";
import { FriendsDoodle } from "@/shared/ui/doodles";
import { EmptyNote } from "@/shared/ui/empty-note";
import { NavRow } from "@/shared/ui/nav-row";
import { RemoveRowButton } from "@/shared/ui/remove-row-button";
import { ScreenError, ScreenLoading } from "@/shared/ui/screen-status";
import { SectionHeading } from "@/shared/ui/section-heading";
import { StickyActions } from "@/shared/ui/sticky-actions";
import { PublishPackButton } from "@/widgets/share";

export function PacksLibraryScreen() {
  const router = useRouter();
  const confirm = useConfirm();
  const [packs, setPacks] = useState<SharePackSummary[]>([]);
  const [namedMeals, setNamedMeals] = useState<NamedMealHint[]>([]);
  const { loading, begin, done } = useFirstLoad();
  const [error, setError] = useState<string | null>(null);
  const [revokingToken, setRevokingToken] = useState<string | null>(null);
  const [sharingMealId, setSharingMealId] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);

  const load = useCallback(async () => {
    begin();
    setError(null);
    try {
      await cachedGet(
        "/api/packs",
        (data) => {
          setPacks(readSharePacksPayload(data));
          return true;
        },
        () => done(true),
      );
      try {
        await cachedGet("/api/named-meals", (data) => {
          setNamedMeals(readNamedMeals(data));
          return true;
        });
      } catch {
        setNamedMeals([]);
      }
      done(true);
    } catch {
      setError(LOAD_FAILED);
      setPacks([]);
      done(false);
    }
  }, [begin, done]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onRevoke(pack: SharePackSummary) {
    const ok = await confirm({
      message: pack.received ? PACK_REMOVE_SAVED : PACK_REMOVE_LINK,
      confirmLabel: "Убрать",
      cancelLabel: "Оставить",
      destructive: true,
    });
    if (!ok) {
      return;
    }

    setRevokingToken(pack.token);
    try {
      await mutateJson(`/api/packs/${pack.token}/revoke`, { method: "POST" });
      removePackFromListCache(pack.token);
      setPacks((current) => current.filter((row) => row.token !== pack.token));
      haptic("commit");
    } catch {
      setError(LOAD_FAILED);
    } finally {
      setRevokingToken(null);
    }
  }

  async function onShareNamed(meal: NamedMealHint) {
    if (sharingMealId) {
      return;
    }

    setSharingMealId(meal.id);
    setShareError(null);
    try {
      const data = await postJson("/api/packs", {
        kind: "meal",
        namedMealId: meal.id,
      });
      const pack = readSharePackPayload(data);
      if (!pack) {
        setShareError(LOAD_FAILED);
        return;
      }
      router.push(packPath(pack.token, "packs"));
    } catch (caught) {
      setShareError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setSharingMealId(null);
    }
  }

  const listBusy = revokingToken != null;

  return (
    <div className="flex flex-col gap-4">
      <AppHeader title={PACKS_LABEL} backHref="/settings" />

      <div className="screen-pad-x flex flex-col gap-4 pb-36">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Ссылки на день, приём или программу. В них только состав — дневник и
          рабочие веса остаются у тебя.
        </p>

        {!loading && namedMeals.length > 0 ? (
          <section className="flex flex-col gap-2">
            <SectionHeading
              title="Сохранённые приёмы"
              hint="Ссылка откроется карточкой — оттуда её можно отправить."
            />
            <div className="card-surface divide-y divide-border/35 px-4 py-1">
              {namedMeals.map((meal) => (
                <NavRow
                  key={meal.id}
                  title={meal.name}
                  hint={getMealLabel(meal.meal_type)}
                  busy={sharingMealId != null}
                  onClick={() => void onShareNamed(meal)}
                />
              ))}
            </div>
            {shareError ? (
              <p className="text-base leading-snug text-destructive">
                {shareError}
              </p>
            ) : null}
          </section>
        ) : null}

        {loading ? <ScreenLoading /> : null}

        {!loading && error && packs.length === 0 ? (
          <ScreenError message={error} onRetry={() => void load()} />
        ) : null}

        {!loading && !error && packs.length === 0 && namedMeals.length === 0 ? (
          <EmptyNote
            icon={<FriendsDoodle className="h-8 w-8" />}
            title="Пока пусто."
            hint="Поделись едой на день, сохранённым приёмом или программой — ссылка появится здесь."
          />
        ) : null}

        {!loading && packs.length > 0 ? (
          <section className="card-surface animate-rise divide-y divide-border/35 px-4 py-1">
            {packs.map((pack) => (
              <div key={pack.id} className="flex items-center gap-1 py-1">
                <Link
                  href={packPath(pack.token, "packs")}
                  className="min-w-0 flex-1 rounded-xl py-2 transition-colors duration-200 ease-[var(--ease-out-soft)] hover:bg-muted/40"
                >
                  <div className="flex items-center gap-2">
                    <p className="truncate text-base font-semibold">
                      {pack.title}
                    </p>
                    <span className="shrink-0 rounded-full bg-muted/75 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {packKindLabel(pack)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {pack.hint}
                  </p>
                </Link>
                <RemoveRowButton
                  label={pack.received ? "Убрать из списка" : "Убрать ссылку"}
                  disabled={listBusy}
                  onClick={() => void onRevoke(pack)}
                />
              </div>
            ))}
          </section>
        ) : null}

        {!loading && error && packs.length > 0 ? (
          <p className="text-base leading-snug text-destructive">{error}</p>
        ) : null}
      </div>

      {!loading ? (
        <StickyActions>
          <PublishPackButton kind="meals" from="packs" />
          <PublishPackButton kind="workouts" from="packs" />
        </StickyActions>
      ) : null}
    </div>
  );
}

function packKindLabel(pack: SharePackSummary): string {
  return pack.kind === "workouts"
    ? "Тренировки"
    : pack.kind === "meals"
      ? "Еда"
      : "Приём";
}
