"use client";

import { useCallback } from "react";
import { readCoachHome, readCoachIssue } from "@/entities/coach";
import { deleteJson, mutateJson, postJson } from "@/shared/api";
import { LOAD_FAILED } from "@/shared/lib/core";
import { GrantShareScreen } from "@/widgets/grant-link";

export function CoachShareScreen() {
  const load = useCallback(async () => {
    const next = readCoachHome(await mutateJson("/api/coach"));
    if (!next) {
      throw new Error(LOAD_FAILED);
    }
    return next;
  }, []);

  const issue = useCallback(async () => {
    const issued = readCoachIssue(await postJson("/api/coach", {}));
    if (!issued) {
      throw new Error(LOAD_FAILED);
    }
    return issued;
  }, []);

  return (
    <GrantShareScreen
      title="Тренер"
      lead="Тренер открывает YeahBuddy у себя и видит еду, зал и утренний вес. Менять дневник он не может. Ссылка живёт 30 дней."
      shareIdleLabel="Отправить тренеру"
      revokeMessage="Закрыть доступ? Тренер больше не увидит дневник."
      personHref={(id) => `/coach/${id}`}
      load={load}
      issue={issue}
      renew={(id) => postJson(`/api/coach/${id}/renew`, {})}
      revoke={(id) => deleteJson(`/api/coach/${id}`)}
    />
  );
}
