"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { watchVideoBarcode } from "@/entities/food";
import { useOverlayBack } from "@/shared/lib/navigation";
import { haptic, openLiveStream } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";

export function BarcodeScanner({
  onDetected,
  onClose,
}: {
  onDetected: (ean: string) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onDetectedRef = useRef(onDetected);
  const closeOverlay = useOverlayBack(onClose);
  const onCloseRef = useRef(closeOverlay);
  onCloseRef.current = closeOverlay;

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    const abort = new AbortController();
    let stream: MediaStream | null = null;

    void (async () => {
      try {
        haptic("tap");
        stream = await openLiveStream();
        if (abort.signal.aborted) {
          stopMedia(stream);
          return;
        }
        video.srcObject = stream;
        await video.play();
        const ean = await watchVideoBarcode(video, stream, abort.signal);
        if (abort.signal.aborted) {
          return;
        }
        haptic("success");
        onDetectedRef.current(ean);
      } catch {
        if (!abort.signal.aborted) {
          onCloseRef.current();
        }
      }
    })();

    return () => {
      abort.abort();
      video.srcObject = null;
      stopMedia(stream);
    };
  }, []);

  return createPortal(
    <div className="fixed inset-x-0 top-0 bottom-[var(--app-chrome-bottom,0px)] z-50 flex flex-col bg-black">
      <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
        <video
          ref={videoRef}
          className="size-full object-cover"
          playsInline
          muted
          autoPlay
        />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="relative flex h-32 w-[76%] max-w-xs items-center justify-center rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.58)]">
            <span className="absolute top-0 left-0 size-6 rounded-tl-2xl border-t-[3px] border-l-[3px] border-white" />
            <span className="absolute top-0 right-0 size-6 rounded-tr-2xl border-t-[3px] border-r-[3px] border-white" />
            <span className="absolute bottom-0 left-0 size-6 rounded-bl-2xl border-b-[3px] border-l-[3px] border-white" />
            <span className="absolute right-0 bottom-0 size-6 rounded-br-2xl border-r-[3px] border-b-[3px] border-white" />
            <div className="animate-barcode-laser h-[2px] w-[88%] rounded-full bg-primary shadow-[0_0_12px_var(--primary)]" />
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          className="absolute top-[max(0.75rem,var(--app-safe-top))] left-4 h-10 rounded-full border border-white/20 bg-black/45 px-4 text-sm font-medium text-white backdrop-blur-md hover:bg-black/65 hover:text-white"
          onClick={closeOverlay}
        >
          Отмена
        </Button>
      </div>
      <div className="bg-black/90 px-4 pt-3.5 pb-[max(1.5rem,var(--app-safe-bottom))] text-center backdrop-blur-md">
        <p className="text-sm font-medium text-white/90">
          Наведи камеру на штрихкод упаковки
        </p>
      </div>
    </div>,
    document.body,
  );
}

function stopMedia(stream: MediaStream | null) {
  if (!stream) {
    return;
  }
  for (const track of stream.getTracks()) {
    track.stop();
  }
}
