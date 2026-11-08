"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SharePackKind } from "@/entities/share";
import {
  type PackBackFrom,
  packPath,
  readSharePackPayload,
} from "@/entities/share";
import { postJson } from "@/shared/api";
import { cn, LOAD_FAILED } from "@/shared/lib/core";
import { Button } from "@/shared/ui/button";

export function PublishPackButton({
  kind,
  from,
  className,
}: {
  kind: Exclude<SharePackKind, "meal">;
  from: PackBackFrom;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPublish() {
    setBusy(true);
    setError(null);
    try {
      const data = await postJson("/api/packs", { kind });
      const pack = readSharePackPayload(data);
      if (!pack) {
        setError(LOAD_FAILED);
        return;
      }
      router.push(packPath(pack.token, from));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : LOAD_FAILED);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="secondary"
        className={cn("h-14 text-lg", className)}
        disabled={busy}
        onClick={() => void onPublish()}
      >
        {busy
          ? "Сохранение…"
          : kind === "meals"
            ? "Поделиться едой"
            : "Поделиться тренировками"}
      </Button>
      {error ? (
        <p className="text-base leading-snug text-destructive">{error}</p>
      ) : null}
    </div>
  );
}
