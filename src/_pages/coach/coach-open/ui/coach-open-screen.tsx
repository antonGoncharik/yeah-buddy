"use client";

import { useCallback } from "react";
import { readCoachClaim } from "@/entities/coach";
import {
  dismissPendingCoachToken,
  peekPendingCoachToken,
} from "@/entities/share";
import { postJson } from "@/shared/api";
import { LOAD_FAILED } from "@/shared/lib/core";
import { GrantOpenScreen } from "@/widgets/grant-link";

export function CoachOpenScreen() {
  const open = useCallback(async (token: string) => {
    const opened = readCoachClaim(
      await postJson("/api/coach/claim", { token }),
    );
    if (!opened) {
      throw new Error(LOAD_FAILED);
    }
    return opened.id;
  }, []);

  const boardHref = useCallback((id: string) => `/coach/${id}`, []);

  return (
    <GrantOpenScreen
      title="Тренер"
      missingHref="/settings/coach"
      peek={peekPendingCoachToken}
      dismiss={dismissPendingCoachToken}
      open={open}
      boardHref={boardHref}
    />
  );
}
