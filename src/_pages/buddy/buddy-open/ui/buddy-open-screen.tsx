"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { readBuddyClaim } from "@/entities/buddy";
import {
  dismissPendingBuddyToken,
  peekPendingBuddyToken,
} from "@/entities/share";
import { ApiError, postJson } from "@/shared/api";
import { LOAD_FAILED } from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import { Button } from "@/shared/ui/button";
import { ScreenLoading } from "@/shared/ui/screen-status";

export function BuddyOpenScreen() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const claim = useCallback(async () => {
    const token = peekPendingBuddyToken();
    if (!token) {
      router.replace("/settings/buddy");
      return;
    }

    setError(null);
    try {
      const opened = readBuddyClaim(
        await postJson("/api/buddy/claim", { token }),
      );
      if (!opened) {
        throw new Error(LOAD_FAILED);
      }
      dismissPendingBuddyToken(token);
      router.replace(`/buddy/${opened.id}`);
    } catch (caught) {
      if (
        caught instanceof ApiError &&
        (caught.status === 404 || caught.status === 409)
      ) {
        dismissPendingBuddyToken(token);
      }
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    }
  }, [router]);

  useEffect(() => {
    void claim();
  }, [claim]);

  if (!error) {
    return (
      <div className="flex flex-col gap-4">
        <AppHeader title="Пара" backHref="/today" />
        <ScreenLoading />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <AppHeader title="Пара" backHref="/today" />
      <div className="flex flex-col gap-4 px-4">
        <p className="text-base text-muted-foreground">{error}</p>
        <Button
          className="h-14 text-lg"
          variant="outline"
          onClick={() => {
            if (peekPendingBuddyToken()) {
              void claim();
              return;
            }
            router.replace("/today");
          }}
        >
          {peekPendingBuddyToken() ? "Повторить" : "К своему дневнику"}
        </Button>
      </div>
    </div>
  );
}
