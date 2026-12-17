"use client";

import { Camera, Images, LoaderCircle, Sparkles } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import {
  type FoodLabelResult,
  plateRemainingLine,
  requestFoodLabel,
} from "@/entities/ai";
import { isNetworkError, isOffline } from "@/shared/api";
import { AI_LABEL_FAILED, cn, OFFLINE_CAPTURE_HINT } from "@/shared/lib/core";
import { haptic, openLiveStream } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { LabelLiveCamera } from "./label-live-camera";

type ScanState =
  | { status: "idle" }
  | { status: "scanning" }
  | { status: "applied"; remaining: number | null }
  | { status: "error"; message: string };

export function LabelScanCard({
  onScanned,
  embedded = false,
  disabled = false,
  seededRemaining,
}: {
  onScanned: (result: FoodLabelResult) => void;
  embedded?: boolean;
  disabled?: boolean;
  /** Meal-row scan already filled the new-product form. */
  seededRemaining?: number | null;
}) {
  const cameraId = useId();
  const galleryId = useId();
  const cameraRef = useRef<HTMLInputElement>(null);
  const scanGen = useRef(0);
  const [cameraOn, setCameraOn] = useState(false);
  const [liveStream, setLiveStream] = useState<MediaStream | null>(null);
  const [state, setState] = useState<ScanState>({ status: "idle" });
  const busy = disabled || state.status === "scanning";

  useEffect(() => {
    if (seededRemaining === undefined) {
      return;
    }
    setState({ status: "applied", remaining: seededRemaining });
  }, [seededRemaining]);

  useEffect(() => {
    if (!cameraOn) {
      return;
    }
    let stopped = false;
    let stream: MediaStream | null = null;
    void openLiveStream()
      .then((next) => {
        if (stopped) {
          for (const track of next.getTracks()) {
            track.stop();
          }
          return;
        }
        stream = next;
        setLiveStream(next);
      })
      .catch(() => {
        if (stopped) {
          return;
        }
        setCameraOn(false);
        cameraRef.current?.click();
      });
    return () => {
      stopped = true;
      for (const track of stream?.getTracks() ?? []) {
        track.stop();
      }
      setLiveStream(null);
    };
  }, [cameraOn]);

  function dismissLive() {
    setCameraOn(false);
  }

  function cancelLive() {
    scanGen.current += 1;
    setCameraOn(false);
    setState((current) =>
      current.status === "scanning" ? { status: "idle" } : current,
    );
  }

  function startCamera() {
    if (busy) {
      return;
    }
    haptic("tap");
    setCameraOn(true);
  }

  async function handleFile(file: File | undefined) {
    if (!file || busy) {
      return;
    }

    const gen = scanGen.current;

    if (isOffline()) {
      haptic("warn");
      dismissLive();
      setState({ status: "error", message: OFFLINE_CAPTURE_HINT });
      return;
    }

    haptic("tap");
    setState({ status: "scanning" });
    try {
      const result = await requestFoodLabel(file);
      if (gen !== scanGen.current) {
        return;
      }
      dismissLive();
      haptic("commit");
      onScanned(result);
      setState({ status: "applied", remaining: result.remaining });
    } catch (caught) {
      if (gen !== scanGen.current) {
        return;
      }
      dismissLive();
      haptic("warn");
      const message = isNetworkError(caught)
        ? OFFLINE_CAPTURE_HINT
        : caught instanceof Error
          ? caught.message
          : AI_LABEL_FAILED;
      setState({ status: "error", message });
    }
  }

  const remainingHint =
    state.status === "applied" ? plateRemainingLine(state.remaining) : null;

  return (
    <div
      className={cn(
        "flex flex-col gap-2",
        embedded
          ? "rounded-xl border border-border/70 bg-muted/35 p-3"
          : "card-surface px-4 py-3.5",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <Sparkles className="size-4 shrink-0 text-primary" aria-hidden />
            Этикетка по фото
          </p>
          <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
            Сними таблицу КБЖУ на упаковке — поля заполнятся сами.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-2">
        <div className="relative">
          <Button
            type="button"
            variant="secondary"
            className="h-10 w-full gap-1.5 text-sm"
            disabled={busy}
            aria-label="Сфоткать этикетку"
            onClick={() => void startCamera()}
          >
            {state.status === "scanning" ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <Camera className="size-4" aria-hidden />
            )}
            {state.status === "scanning"
              ? "Читаю этикетку…"
              : "Сфоткать этикетку"}
          </Button>
          <input
            ref={cameraRef}
            id={cameraId}
            type="file"
            accept="image/*"
            capture="environment"
            disabled={busy}
            tabIndex={-1}
            aria-hidden
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void handleFile(file);
            }}
          />
        </div>

        <div className="relative">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="pointer-events-none size-10"
            disabled={busy}
            tabIndex={-1}
            aria-hidden
          >
            <Images className="size-4" aria-hidden />
          </Button>
          <input
            id={galleryId}
            type="file"
            accept="image/*"
            disabled={busy}
            aria-label="Выбрать фото этикетки из галереи"
            className="absolute inset-0 z-10 cursor-pointer opacity-0 disabled:pointer-events-none"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void handleFile(file);
            }}
          />
        </div>
      </div>

      {state.status === "applied" ? (
        <p className="text-xs leading-snug text-muted-foreground">
          Поля заполнены — проверь цифры.
          {remainingHint ? ` ${remainingHint}` : ""}
        </p>
      ) : null}

      {state.status === "error" ? (
        <p className="text-xs leading-snug text-destructive">{state.message}</p>
      ) : null}

      {liveStream ? (
        <LabelLiveCamera
          stream={liveStream}
          reading={state.status === "scanning"}
          onCancel={cancelLive}
          onCapture={(file) => {
            void handleFile(file);
          }}
        />
      ) : null}
    </div>
  );
}
