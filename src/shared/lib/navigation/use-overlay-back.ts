"use client";

import { useEffect, useRef } from "react";
import {
  overlayBackMissed,
  overlayIdFromState,
  pushOverlay,
  releaseOverlay,
} from "./overlay-history";

/** One history step for a camera or portion. Back closes it. */
export function useOverlayBack(onClose: () => void): () => void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const idRef = useRef<number | null>(null);
  const fallbackRef = useRef<number | null>(null);

  useEffect(() => {
    const id = pushOverlay(() => onCloseRef.current());
    idRef.current = id;
    return () => {
      idRef.current = null;
      if (fallbackRef.current != null) {
        window.clearTimeout(fallbackRef.current);
        fallbackRef.current = null;
      }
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
    if (fallbackRef.current != null) {
      window.clearTimeout(fallbackRef.current);
    }
    fallbackRef.current = window.setTimeout(() => {
      fallbackRef.current = null;
      if (
        !overlayBackMissed({
          armedId: idRef.current,
          historyId: overlayIdFromState(window.history.state),
        }) ||
        idRef.current !== id
      ) {
        return;
      }
      releaseOverlay(id);
      idRef.current = null;
      onCloseRef.current();
    }, 48);
  };
}
