"use client";

import { useCallback } from "react";
import { readBuddyHome, readBuddyIssue } from "@/entities/buddy";
import { deleteJson, mutateJson, postJson } from "@/shared/api";
import { LOAD_FAILED } from "@/shared/lib/core";
import { GrantShareScreen } from "@/widgets/grant-link";

export function BuddyShareScreen() {
  const load = useCallback(async () => {
    const next = readBuddyHome(await mutateJson("/api/buddy"));
    if (!next) {
      throw new Error(LOAD_FAILED);
    }
    return next;
  }, []);

  const issue = useCallback(async () => {
    const issued = readBuddyIssue(await postJson("/api/buddy", {}));
    if (!issued) {
      throw new Error(LOAD_FAILED);
    }
    return issued;
  }, []);

  return (
    <GrantShareScreen
      title="Пара"
      lead="Пара открывает YeahBuddy у себя и видит еду, зал и утренний вес. Менять дневник он не может. Ссылка живёт 30 дней."
      shareIdleLabel="Отправить другу"
      revokeMessage="Закрыть доступ? Пара больше не увидит дневник."
      personHref={(id) => `/buddy/${id}`}
      load={load}
      issue={issue}
      renew={(id) => postJson(`/api/buddy/${id}/renew`, {})}
      revoke={(id) => deleteJson(`/api/buddy/${id}`)}
    />
  );
}
