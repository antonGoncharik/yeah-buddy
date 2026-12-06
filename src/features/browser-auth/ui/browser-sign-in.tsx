"use client";

import { startAuthentication } from "@simplewebauthn/browser";
import { useEffect, useRef, useState } from "react";
import { isRecord } from "@/shared/api";
import {
  BROWSER_SIGN_IN_FAILED,
  BROWSER_SIGN_IN_LEAD,
  BROWSER_SIGN_IN_PASSKEY,
  BROWSER_SIGN_IN_PASSKEY_BUSY,
  BROWSER_SIGN_IN_PASSKEY_MISSING,
  BROWSER_SIGN_IN_TITLE,
} from "@/shared/lib/core";
import { Button } from "@/shared/ui/button";

type WidgetUser = {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number;
  hash: string;
};

declare global {
  interface Window {
    YeahBuddyTelegramAuth?: (user: WidgetUser) => void;
  }
}

export function BrowserSignIn() {
  const widgetRef = useRef<HTMLDivElement>(null);
  const [botUsername, setBotUsername] = useState<string | null>(null);
  const [passkey, setPasskey] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPasskey(typeof window.PublicKeyCredential === "function");
    let cancelled = false;
    void fetch("/api/auth/browser", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) {
          return null;
        }
        const body: unknown = await response.json().catch(() => null);
        if (!isRecord(body) || typeof body.botUsername !== "string") {
          return null;
        }
        const name = body.botUsername.trim().replace(/^@/, "");
        return name === "" ? null : name;
      })
      .then((name) => {
        if (!cancelled) {
          setBotUsername(name);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBotUsername(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const container = widgetRef.current;
    if (!container || !botUsername) {
      return;
    }

    window.YeahBuddyTelegramAuth = (user) => {
      void signInWithWidget(user, setBusy, setError);
    };

    const script = document.createElement("script");
    script.async = true;
    script.src = "https://telegram.org/js/telegram-widget.js?22";
    script.setAttribute("data-telegram-login", botUsername);
    script.setAttribute("data-size", "large");
    script.setAttribute("data-radius", "12");
    script.setAttribute("data-userpic", "false");
    script.setAttribute("data-lang", "ru");
    script.setAttribute("data-onauth", "YeahBuddyTelegramAuth(user)");
    container.replaceChildren(script);

    return () => {
      delete window.YeahBuddyTelegramAuth;
      container.replaceChildren();
    };
  }, [botUsername]);

  if (!botUsername && !passkey) {
    return null;
  }

  return (
    <section className="card-surface mt-8 flex w-full max-w-md flex-col gap-3 p-5 text-left">
      <h2 className="text-lg font-semibold tracking-tight">
        {BROWSER_SIGN_IN_TITLE}
      </h2>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {BROWSER_SIGN_IN_LEAD}
      </p>
      {botUsername ? <div ref={widgetRef} className="min-h-10" /> : null}
      {passkey ? (
        <Button
          type="button"
          variant="secondary"
          className="h-12 text-base"
          disabled={busy}
          onClick={() => void signInWithPasskey(setBusy, setError)}
        >
          {busy ? BROWSER_SIGN_IN_PASSKEY_BUSY : BROWSER_SIGN_IN_PASSKEY}
        </Button>
      ) : null}
      {error ? (
        <p className="text-sm leading-snug text-destructive">{error}</p>
      ) : null}
    </section>
  );
}

async function signInWithWidget(
  user: WidgetUser,
  setBusy: (busy: boolean) => void,
  setError: (error: string | null) => void,
): Promise<void> {
  setBusy(true);
  setError(null);
  try {
    const fields: Record<string, string> = {
      id: String(user.id),
      auth_date: String(user.auth_date),
      hash: user.hash,
    };
    if (user.first_name) {
      fields.first_name = user.first_name;
    }
    if (user.last_name) {
      fields.last_name = user.last_name;
    }
    if (user.username) {
      fields.username = user.username;
    }
    if (user.photo_url) {
      fields.photo_url = user.photo_url;
    }

    const response = await fetch("/api/auth/telegram-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...fields,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    });
    if (!response.ok) {
      setError(await readError(response));
      return;
    }
    window.location.assign("/today");
  } catch {
    setError(BROWSER_SIGN_IN_FAILED);
  } finally {
    setBusy(false);
  }
}

async function signInWithPasskey(
  setBusy: (busy: boolean) => void,
  setError: (error: string | null) => void,
): Promise<void> {
  setBusy(true);
  setError(null);
  try {
    const optionsResponse = await fetch("/api/auth/passkey/login/options", {
      method: "POST",
    });
    if (!optionsResponse.ok) {
      setError(await readError(optionsResponse));
      return;
    }
    const options: unknown = await optionsResponse.json();
    const assertion = await startAuthentication({
      optionsJSON: options as Parameters<
        typeof startAuthentication
      >[0]["optionsJSON"],
    });
    const response = await fetch("/api/auth/passkey/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(assertion),
    });
    if (response.status === 404) {
      setError(BROWSER_SIGN_IN_PASSKEY_MISSING);
      return;
    }
    if (!response.ok) {
      setError(await readError(response));
      return;
    }
    window.location.assign("/today");
  } catch (error) {
    if (!cancelledPasskey(error)) {
      setError(BROWSER_SIGN_IN_FAILED);
    }
  } finally {
    setBusy(false);
  }
}

async function readError(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  if (isRecord(body) && typeof body.error === "string" && body.error !== "") {
    return body.error;
  }
  return BROWSER_SIGN_IN_FAILED;
}

function cancelledPasskey(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "NotAllowedError" || error.name === "AbortError")
  );
}
