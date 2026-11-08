"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { readCoachClaim } from "@/entities/coach";
import {
  dismissPendingCoachToken,
  peekPendingCoachToken,
} from "@/entities/share";
import { ApiError, postJson } from "@/shared/api";
import { LOAD_FAILED } from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import { Button } from "@/shared/ui/button";
import { ScreenLoading } from "@/shared/ui/screen-status";

export function CoachOpenScreen() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const claim = useCallback(async () => {
    const token = peekPendingCoachToken();
    if (!token) {
      router.replace("/settings/coach");
      return;
    }

    setError(null);
    try {
      const opened = readCoachClaim(
        await postJson("/api/coach/claim", { token }),
      );
      if (!opened) {
        throw new Error(LOAD_FAILED);
      }
      dismissPendingCoachToken(token);
      router.replace(`/coach/${opened.id}`);
    } catch (caught) {
      if (
        caught instanceof ApiError &&
        (caught.status === 404 || caught.status === 409)
      ) {
        dismissPendingCoachToken(token);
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
        <AppHeader title="Тренер" backHref="/today" />
        <ScreenLoading />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <AppHeader title="Тренер" backHref="/today" />
      <div className="flex flex-col gap-4 px-4">
        <p className="text-base text-muted-foreground">{error}</p>
        <Button
          className="h-14 text-lg"
          variant="outline"
          onClick={() => {
            if (peekPendingCoachToken()) {
              void claim();
              return;
            }
            router.replace("/today");
          }}
        >
          {peekPendingCoachToken() ? "Повторить" : "К своему дневнику"}
        </Button>
      </div>
    </div>
  );
}
