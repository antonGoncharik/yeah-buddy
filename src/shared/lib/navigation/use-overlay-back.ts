"use client";

import { useEffect, useRef } from "react";
import {
  overlayIdFromState,
  pushOverlay,
  releaseOverlay,
} from "./overlay-history";

/** One history step for a camera or portion. Back closes it. */
export function useOverlayBack(onClose: () => void): () => void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const idRef = useRef<number | null>(null);

  useEffect(() => {
    const id = pushOverlay(() => onCloseRef.current());
    idRef.current = id;
    return () => {
      idRef.current = null;
      releaseOverlay(id);
    };
  }, []);

  return () => {
    const id = idRef.current;
    if (
      id == null ||
      typeof window === "undefined" ||
      overlayIdFromState(window.history.state) !== id
    ) {
      onCloseRef.current();
      return;
    }
    window.history.back();
  };
}
