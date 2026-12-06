"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TelegramViewport } from "@/_app/telegram-viewport";
import { trackClientEvent } from "@/entities/growth/analytics";
import {
  readInvitePayload,
  rememberIncomingStart,
  startPayloadFromLocation,
} from "@/entities/share";
import { flushOutbox } from "@/entities/sync";
import {
  ensureCacheOwner,
  hasLocalDiary,
  readUserIdFromAuthBody,
} from "@/shared/api";
import { APP_NAME, LOAD_FAILED } from "@/shared/lib/core";
import {
  bindTelegramFullscreen,
  captureTelegramLaunchFromLocation,
  clearTelegramInitReloadFlag,
  getTelegramLaunchProfile,
  loadTelegramWebApp,
  recoverTelegramInitOnce,
  type TelegramFullscreenHost,
  waitForTelegramInitData,
} from "@/shared/lib/telegram";
import { BootSplashProvider, useBootSplash } from "@/shared/ui/boot-splash";
import { Button } from "@/shared/ui/button";
import { ScreenLoading } from "@/shared/ui/screen-status";
import { OutsideTelegramScreen } from "@/widgets/day";

type GateState = "loading" | "ready" | "outside" | "error";

export function TelegramGate({ children }: { children: React.ReactNode }) {
  return (
    <BootSplashProvider>
      <TelegramGateBody>{children}</TelegramGateBody>
    </BootSplashProvider>
  );
}

function TelegramGateBody({ children }: { children: React.ReactNode }) {
  const boot = useBootSplash();
  const [state, setState] = useState<GateState>("loading");
  const [openUrl, setOpenUrl] = useState<string | null>(null);
  const releaseFullscreen = useRef<(() => void) | undefined>(undefined);

  const authenticate = useCallback(async () => {
    setState("loading");

    try {
      captureTelegramLaunchFromLocation();
      let webApp: Awaited<ReturnType<typeof loadTelegramWebApp>>;
      try {
        webApp = await loadTelegramWebApp();
      } catch (error) {
        if (
          error instanceof Error &&
          error.message === "telegram init reload"
        ) {
          return;
        }
        throw error;
      }
      if (!releaseFullscreen.current) {
        const host = webApp as TelegramFullscreenHost;
        const launch = getTelegramLaunchProfile();
        if (launch.expandOnly) {
          host.expand?.();
        } else if (launch.bindFullscreen) {
          releaseFullscreen.current = bindTelegramFullscreen(host);
        }
      }
      rememberIncomingStart(
        startPayloadFromLocation({
          telegramStartParam: webApp.initDataUnsafe?.start_param,
          search: window.location.search,
          hash: window.location.hash,
        }),
      );

      const initData = await waitForTelegramInitData();
      if (!initData && recoverTelegramInitOnce()) {
        return;
      }
      if (initData) {
        let response: Response;
        try {
          response = await fetch("/api/auth/telegram", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              initData,
              timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            }),
          });
        } catch {
          if (hasLocalDiary()) {
            setState("ready");
            return;
          }
          setState("error");
          return;
        }

        if (response.status === 401) {
          setOpenUrl(await loadOpenUrl());
          setState("outside");
          return;
        }

        if (!response.ok) {
          throw new Error("auth failed");
        }

        const authBody: unknown = await response.json().catch(() => null);
        const userId = readUserIdFromAuthBody(authBody);
        if (userId) {
          ensureCacheOwner(userId);
        }
        if (webApp.initDataUnsafe?.start_param === "open") {
          void trackClientEvent("reminder_opened", { via: "start_param" });
        }
        void flushOutbox();

        clearTelegramInitReloadFlag();
        setState("ready");
        return;
      }

      const restored = await restoreBrowserSession();
      if (restored === "ready") {
        setState("ready");
        return;
      }
      if (restored === "offline") {
        if (hasLocalDiary()) {
          setState("ready");
          return;
        }
        setState("error");
        return;
      }

      let devResponse: Response;
      try {
        devResponse = await fetch("/api/auth/dev", { method: "POST" });
      } catch {
        if (hasLocalDiary()) {
          setState("ready");
          return;
        }
        setState("error");
        return;
      }
      if (devResponse.ok) {
        const authBody: unknown = await devResponse.json().catch(() => null);
        const userId = readUserIdFromAuthBody(authBody);
        if (userId) {
          ensureCacheOwner(userId);
        }
        void flushOutbox();
        setState("ready");
        return;
      }

      setOpenUrl(await loadOpenUrl());
      setState("outside");
    } catch {
      setState("error");
    }
  }, []);

  useEffect(() => {
    void authenticate();
  }, [authenticate]);

  useEffect(() => {
    return () => {
      releaseFullscreen.current?.();
      releaseFullscreen.current = undefined;
    };
  }, []);

  useEffect(() => {
    if (state === "ready") {
      boot?.armIfIdle();
    }
  }, [boot, state]);

  const showSplash = state === "loading" || (state === "ready" && boot?.active);

  return (
    <>
      <TelegramViewport />
      {state === "ready" ? children : null}
      {state === "outside" || state === "error" ? (
        <main className="app-viewport-min flex flex-col items-center overflow-y-auto px-6 pt-[var(--app-safe-top)] pb-[var(--app-safe-bottom)]">
          {state === "outside" ? (
            <div className="my-auto w-full max-w-5xl py-10 sm:py-14">
              <OutsideTelegramScreen openUrl={openUrl} />
            </div>
          ) : null}
          {state === "error" ? (
            <div className="animate-rise my-auto flex flex-col items-center gap-4 py-8 text-center">
              <p className="text-xl font-semibold">{LOAD_FAILED}</p>
              <Button
                className="h-14 min-w-40 text-lg"
                onClick={() => void authenticate()}
              >
                Повторить
              </Button>
            </div>
          ) : null}
        </main>
      ) : null}
      {showSplash ? <ScreenLoading splash title={APP_NAME} /> : null}
    </>
  );
}

async function restoreBrowserSession(): Promise<
  "ready" | "offline" | "absent"
> {
  let response: Response;
  try {
    response = await fetch("/api/auth/session", { cache: "no-store" });
  } catch {
    return "offline";
  }

  if (response.status === 401) {
    return "absent";
  }
  if (!response.ok) {
    throw new Error("session failed");
  }

  const authBody: unknown = await response.json().catch(() => null);
  const userId = readUserIdFromAuthBody(authBody);
  if (userId) {
    ensureCacheOwner(userId);
  }
  void flushOutbox();
  return "ready";
}

async function loadOpenUrl(): Promise<string | null> {
  try {
    const response = await fetch("/api/open", { cache: "no-store" });
    const invite = readInvitePayload(await response.json().catch(() => null));
    return invite?.url ?? null;
  } catch {
    return null;
  }
}
