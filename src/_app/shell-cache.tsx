"use client";

import { useEffect } from "react";

const WARMED = "yb.v1:shell-warmed";

export function ShellCache() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      return;
    }
    if (!("serviceWorker" in navigator)) {
      return;
    }

    let cancelled = false;
    const warm = () => {
      if (!cancelled) {
        void warmShell();
      }
    };

    void navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then(() => {
        if (cancelled) {
          return;
        }
        if (navigator.serviceWorker.controller) {
          warm();
          return;
        }
        navigator.serviceWorker.addEventListener("controllerchange", warm, {
          once: true,
        });
      })
      .catch(() => {
        // private mode, or a browser that refuses the worker
      });

    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener("controllerchange", warm);
    };
  }, []);

  return null;
}

async function warmShell(): Promise<void> {
  try {
    if (sessionStorage.getItem(WARMED) === "1") {
      return;
    }
  } catch {
    // session storage can be blocked; still try once
  }

  const urls = new Set<string>(["/today", "/workouts", "/settings"]);
  for (const entry of performance.getEntriesByType("resource")) {
    try {
      const url = new URL(entry.name);
      if (url.origin !== window.location.origin) {
        continue;
      }
      if (!url.pathname.startsWith("/_next/static/")) {
        continue;
      }
      if (url.pathname.endsWith(".map")) {
        continue;
      }
      urls.add(`${url.pathname}${url.search}`);
    } catch {
      // ignore a resource URL the browser could not parse
    }
  }

  await Promise.all(
    [...urls].map((url) =>
      fetch(url, { credentials: "same-origin" }).catch(() => null),
    ),
  );

  try {
    sessionStorage.setItem(WARMED, "1");
  } catch {
    // the shell is still cached for this load
  }
}
