"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/shared/api";
import { LOAD_FAILED } from "@/shared/lib/core";
import { AppHeader } from "@/shared/ui/app-header";
import { Button } from "@/shared/ui/button";
import { ScreenLoading } from "@/shared/ui/screen-status";

export function GrantOpenScreen({
  title,
  missingHref,
  peek,
  dismiss,
  open,
  boardHref,
}: {
  title: string;
  missingHref: string;
  peek: () => string | null;
  dismiss: (token: string) => void;
  open: (token: string) => Promise<string>;
  boardHref: (id: string) => string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const claim = useCallback(async () => {
    const token = peek();
    if (!token) {
      router.replace(missingHref);
      return;
    }

    setError(null);
    try {
      const id = await open(token);
      dismiss(token);
      router.replace(boardHref(id));
    } catch (caught) {
      if (
        caught instanceof ApiError &&
        (caught.status === 404 || caught.status === 409)
      ) {
        dismiss(token);
      }
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    }
  }, [boardHref, dismiss, missingHref, open, peek, router]);

  useEffect(() => {
    void claim();
  }, [claim]);

  if (!error) {
    return (
      <div className="flex flex-col gap-4">
        <AppHeader title={title} backHref="/today" />
        <ScreenLoading />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <AppHeader title={title} backHref="/today" />
      <div className="flex flex-col gap-4 px-4">
        <p className="text-base text-muted-foreground">{error}</p>
        <Button
          className="h-14 text-lg"
          variant="outline"
          onClick={() => {
            if (peek()) {
              void claim();
              return;
            }
            router.replace("/today");
          }}
        >
          {peek() ? "Повторить" : "К своему дневнику"}
        </Button>
      </div>
    </div>
  );
}
