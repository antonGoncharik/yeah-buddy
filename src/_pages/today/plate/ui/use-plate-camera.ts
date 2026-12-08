"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  haptic,
  openLiveStream,
  watchHtmlCapture,
} from "@/shared/lib/telegram";

export function usePlateCamera({
  busy,
  onFile,
}: {
  busy: boolean;
  onFile: (file: File) => void;
}) {
  const cameraId = useId();
  const galleryId = useId();
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const liveStreamRef = useRef<MediaStream | null>(null);
  const watchRef = useRef(0);
  const htmlFallbackRef = useRef(false);
  const shotRef = useRef(false);
  const aliveRef = useRef(true);
  const liveGen = useRef(0);
  const [liveCamera, setLiveCamera] = useState(false);
  const [liveStream, setLiveStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    liveStreamRef.current = liveStream;
  }, [liveStream]);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      liveGen.current += 1;
      stopMedia(liveStreamRef.current);
      liveStreamRef.current = null;
    };
  }, []);

  async function startCamera(clickInput: boolean) {
    const input = cameraRef.current;
    if (!input || busy) {
      return;
    }
    const watch = ++watchRef.current;
    const pending = watchHtmlCapture(input);
    if (clickInput) {
      input.click();
    }
    const result = await pending;
    if (!aliveRef.current || watch !== watchRef.current) {
      return;
    }
    if (result instanceof File) {
      onFile(result);
      return;
    }
    if (result === "live" && !htmlFallbackRef.current) {
      void startLiveCamera();
    }
  }

  async function startLiveCamera() {
    if (busy) {
      return;
    }
    haptic("tap");
    htmlFallbackRef.current = false;
    shotRef.current = false;
    const gen = ++liveGen.current;
    try {
      const stream = await openLiveStream();
      if (!aliveRef.current || gen !== liveGen.current) {
        stopMedia(stream);
        return;
      }
      stopMedia(liveStreamRef.current);
      liveStreamRef.current = stream;
      setLiveStream(stream);
      setLiveCamera(true);
    } catch {
      if (!aliveRef.current || gen !== liveGen.current) {
        return;
      }
      htmlFallbackRef.current = true;
      void startCamera(true);
    }
  }

  function closeLiveCamera() {
    liveGen.current += 1;
    stopMedia(liveStreamRef.current);
    liveStreamRef.current = null;
    setLiveStream(null);
    setLiveCamera(false);
  }

  function captureLive(file: File) {
    if (shotRef.current) {
      return;
    }
    shotRef.current = true;
    closeLiveCamera();
    onFile(file);
  }

  return {
    cameraId,
    galleryId,
    cameraRef,
    galleryRef,
    liveCamera,
    liveStream,
    startLiveCamera,
    closeLiveCamera,
    captureLive,
  };
}

function stopMedia(stream: MediaStream | null) {
  if (!stream) {
    return;
  }
  for (const track of stream.getTracks()) {
    track.stop();
  }
}
