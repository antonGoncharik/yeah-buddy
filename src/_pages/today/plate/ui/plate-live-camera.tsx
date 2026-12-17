"use client";

import { useEffect, useRef, useState } from "react";
import { fitPlateCaptureSize } from "@/entities/ai";
import { AI_PLATE_PHOTO_FAILED, cn } from "@/shared/lib/core";
import { useOverlayBack } from "@/shared/lib/navigation";
import { haptic, openLiveStream } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";

export function PlateLiveCamera({
  stream,
  onCapture,
  onCancel,
}: {
  stream?: MediaStream | null;
  onCapture: (file: File) => void;
  onCancel: () => void;
}) {
  const closeOverlay = useOverlayBack(onCancel);
  const videoRef = useRef<HTMLVideoElement>(null);
  const freezeRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const capturingRef = useRef(false);
  const flashTimerRef = useRef<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [frozen, setFrozen] = useState(false);
  const [flash, setFlash] = useState(false);
  const [capturing, setCapturing] = useState(false);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) {
      return;
    }

    let stopped = false;

    async function start(target: HTMLVideoElement) {
      try {
        const next = stream ?? (await openLiveStream());
        if (stopped) {
          for (const track of next.getTracks()) {
            track.stop();
          }
          return;
        }
        streamRef.current = next;
        target.srcObject = next;
        await target.play();
      } catch {
        if (!stopped) {
          setError(AI_PLATE_PHOTO_FAILED);
        }
      }
    }

    void start(node);

    return () => {
      stopped = true;
      if (flashTimerRef.current != null) {
        window.clearTimeout(flashTimerRef.current);
      }
      node.srcObject = null;
      const current = streamRef.current;
      if (current && current !== stream) {
        for (const track of current.getTracks()) {
          track.stop();
        }
      }
    };
  }, [stream]);

  async function shoot() {
    if (capturingRef.current) {
      return;
    }
    capturingRef.current = true;
    setCapturing(true);
    setError(null);

    const video = videoRef.current;
    const freeze = freezeRef.current;
    if (!video || !freeze || !drawPlateFrame(video, freeze)) {
      capturingRef.current = false;
      setCapturing(false);
      setError(AI_PLATE_PHOTO_FAILED);
      return;
    }

    setFrozen(true);
    haptic("commit");
    setFlash(true);
    if (flashTimerRef.current != null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      flashTimerRef.current = null;
      setFlash(false);
    }, 140);
    video.pause();

    try {
      const blob = await canvasJpeg(freeze);
      onCapture(new File([blob], "plate.jpg", { type: "image/jpeg" }));
    } catch {
      capturingRef.current = false;
      setCapturing(false);
      setFrozen(false);
      setError(AI_PLATE_PHOTO_FAILED);
      void video.play();
    }
  }

  return (
    <div className="fixed inset-x-0 top-0 bottom-[var(--app-chrome-bottom,0px)] z-40 flex flex-col bg-black">
      <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
        <video
          ref={videoRef}
          className="size-full object-contain"
          playsInline
          muted
          autoPlay
        />
        <canvas
          ref={freezeRef}
          className={cn(
            "pointer-events-none absolute inset-0 size-full object-contain",
            frozen ? "opacity-100" : "opacity-0",
          )}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 flex items-center justify-center p-8 pt-[max(2rem,var(--app-safe-top))]"
        >
          <div className="relative aspect-square w-full max-w-72">
            <span className="absolute top-0 left-0 size-7 rounded-tl-2xl border-t-2 border-l-2 border-white/65" />
            <span className="absolute top-0 right-0 size-7 rounded-tr-2xl border-t-2 border-r-2 border-white/65" />
            <span className="absolute bottom-0 left-0 size-7 rounded-bl-2xl border-b-2 border-l-2 border-white/65" />
            <span className="absolute right-0 bottom-0 size-7 rounded-br-2xl border-r-2 border-b-2 border-white/65" />
          </div>
        </div>
        {flash ? (
          <div className="pointer-events-none absolute inset-0 bg-white" />
        ) : null}
      </div>
      <div className="flex flex-col items-center gap-3 bg-black/75 px-5 pt-4 pb-[max(1.5rem,var(--app-safe-bottom))] backdrop-blur-xl">
        {error ? <p className="text-sm text-red-200">{error}</p> : null}
        <div className="grid w-full max-w-sm grid-cols-3 items-center">
          <Button
            type="button"
            variant="ghost"
            className="h-11 justify-self-start rounded-full px-4 text-sm font-medium text-white/85 hover:bg-white/12 hover:text-white"
            onClick={closeOverlay}
          >
            Отмена
          </Button>
          {error ? (
            <span />
          ) : (
            <button
              type="button"
              aria-label={capturing ? "Снято" : "Снять"}
              disabled={capturing}
              onClick={() => void shoot()}
              className="group flex size-18 items-center justify-center justify-self-center rounded-full border-[3px] border-white/90 p-1 transition-transform active:scale-92 disabled:opacity-60"
            >
              <span className="size-full rounded-full bg-white transition-transform duration-150 group-active:scale-90" />
            </button>
          )}
          <span />
        </div>
      </div>
    </div>
  );
}

function drawPlateFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
): boolean {
  if (video.videoWidth < 8 || video.videoHeight < 8) {
    return false;
  }

  const size = fitPlateCaptureSize(video.videoWidth, video.videoHeight);
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (!context) {
    return false;
  }
  context.drawImage(video, 0, 0, size.width, size.height);
  return true;
}

function canvasJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob || blob.size < 32) {
          reject(new Error("encode"));
          return;
        }
        resolve(blob);
      },
      "image/jpeg",
      0.85,
    );
  });
}
