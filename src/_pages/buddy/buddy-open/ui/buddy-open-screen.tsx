"use client";

import { useCallback } from "react";
import { readBuddyClaim } from "@/entities/buddy";
import {
  dismissPendingBuddyToken,
  peekPendingBuddyToken,
} from "@/entities/share";
import { postJson } from "@/shared/api";
import { LOAD_FAILED } from "@/shared/lib/core";
import { GrantOpenScreen } from "@/widgets/grant-link";

export function BuddyOpenScreen() {
  const open = useCallback(async (token: string) => {
    const opened = readBuddyClaim(
      await postJson("/api/buddy/claim", { token }),
    );
    if (!opened) {
      throw new Error(LOAD_FAILED);
    }
    return opened.id;
  }, []);

  const boardHref = useCallback((id: string) => `/buddy/${id}`, []);

  return (
    <GrantOpenScreen
      title="Пара"
      missingHref="/settings/buddy"
      peek={peekPendingBuddyToken}
      dismiss={dismissPendingBuddyToken}
      open={open}
      boardHref={boardHref}
    />
  );
}
