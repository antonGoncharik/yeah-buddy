"use client";

import { startRegistration } from "@simplewebauthn/browser";
import { useEffect, useState } from "react";
import { isOffline, isRecord } from "@/shared/api";
import {
  BROWSER_SIGN_IN_FAILED,
  LOAD_FAILED,
  PASSKEY_SETTINGS_ADD,
  PASSKEY_SETTINGS_BUSY,
  PASSKEY_SETTINGS_LEAD,
  PASSKEY_SETTINGS_OFFLINE,
  PASSKEY_SETTINGS_REMOVE,
  PASSKEY_SETTINGS_REMOVE_CONFIRM,
  PASSKEY_SETTINGS_SAVED,
  PASSKEY_SETTINGS_TITLE,
  PASSKEY_SETTINGS_UNSUPPORTED,
} from "@/shared/lib/core";
import { haptic } from "@/shared/lib/telegram";
import { Button } from "@/shared/ui/button";
import { useConfirm } from "@/shared/ui/confirm-provider";

type SavedPasskey = {
  id: string;
  createdAt: string;
};

export function PasskeySettings() {
  const confirm = useConfirm();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [offline, setOffline] = useState(false);
  const [keys, setKeys] = useState<SavedPasskey[]>([]);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSupported(typeof window.PublicKeyCredential === "function");
    const sync = () => setOffline(isOffline());
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    void loadKeys(setKeys, setError);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  if (supported === false) {
    return (
      <section className="card-surface flex flex-col gap-2 px-5 py-4">
        <h2 className="text-xl font-semibold">{PASSKEY_SETTINGS_TITLE}</h2>
        <p className="text-sm text-muted-foreground">
          {PASSKEY_SETTINGS_UNSUPPORTED}
        </p>
      </section>
    );
  }

  if (supported == null) {
    return null;
  }

  return (
    <section className="card-surface flex flex-col gap-3 px-5 py-4">
      <h2 className="text-xl font-semibold">{PASSKEY_SETTINGS_TITLE}</h2>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {PASSKEY_SETTINGS_LEAD}
      </p>
      {offline ? (
        <p className="text-sm text-muted-foreground">
          {PASSKEY_SETTINGS_OFFLINE}
        </p>
      ) : null}
      {keys.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {keys.map((key) => (
            <li
              key={key.id}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span className="text-muted-foreground">
                {formatKeyDate(key.createdAt)}
              </span>
              <Button
                type="button"
                variant="ghost"
                className="h-10 px-3 text-sm"
                disabled={busy}
                onClick={() =>
                  void removeKey(key.id, confirm, setKeys, setBusy, setError)
                }
              >
                {PASSKEY_SETTINGS_REMOVE}
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <Button
        type="button"
        variant="secondary"
        className="h-12 text-base"
        disabled={busy || offline}
        onClick={() =>
          void addKey(setKeys, setBusy, setSaved, setError, setOffline)
        }
      >
        {busy ? PASSKEY_SETTINGS_BUSY : PASSKEY_SETTINGS_ADD}
      </Button>
      {saved ? (
        <p className="text-sm text-muted-foreground">
          {PASSKEY_SETTINGS_SAVED}
        </p>
      ) : null}
      {error ? (
        <p className="text-sm leading-snug text-destructive">{error}</p>
      ) : null}
    </section>
  );
}

async function loadKeys(
  setKeys: (keys: SavedPasskey[]) => void,
  setError: (error: string | null) => void,
): Promise<void> {
  try {
    const response = await fetch("/api/auth/passkey", { cache: "no-store" });
    if (!response.ok) {
      return;
    }
    const body: unknown = await response.json().catch(() => null);
    setKeys(readKeys(body));
  } catch {
    setError(null);
  }
}

async function addKey(
  setKeys: (keys: SavedPasskey[]) => void,
  setBusy: (busy: boolean) => void,
  setSaved: (saved: boolean) => void,
  setError: (error: string | null) => void,
  setOffline: (offline: boolean) => void,
): Promise<void> {
  if (isOffline()) {
    setOffline(true);
    return;
  }
  setBusy(true);
  setSaved(false);
  setError(null);
  try {
    const optionsResponse = await fetch("/api/auth/passkey/register/options", {
      method: "POST",
    });
    if (!optionsResponse.ok) {
      setError(await readError(optionsResponse));
      return;
    }
    const options: unknown = await optionsResponse.json();
    const attestation = await startRegistration({
      optionsJSON: options as Parameters<
        typeof startRegistration
      >[0]["optionsJSON"],
    });
    const response = await fetch("/api/auth/passkey/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(attestation),
    });
    if (!response.ok) {
      setError(await readError(response));
      return;
    }
    haptic("commit");
    setSaved(true);
    await loadKeys(setKeys, setError);
  } catch (error) {
    if (!cancelledPasskey(error)) {
      haptic("error");
      setError(BROWSER_SIGN_IN_FAILED);
    }
  } finally {
    setBusy(false);
  }
}

async function removeKey(
  id: string,
  confirm: (input: {
    message: string;
    confirmLabel: string;
    cancelLabel: string;
    destructive: boolean;
  }) => Promise<boolean>,
  setKeys: (keys: SavedPasskey[]) => void,
  setBusy: (busy: boolean) => void,
  setError: (error: string | null) => void,
): Promise<void> {
  const ok = await confirm({
    message: PASSKEY_SETTINGS_REMOVE_CONFIRM,
    confirmLabel: PASSKEY_SETTINGS_REMOVE,
    cancelLabel: "Оставить",
    destructive: true,
  });
  if (!ok) {
    return;
  }
  setBusy(true);
  setError(null);
  try {
    const response = await fetch("/api/auth/passkey", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (!response.ok) {
      setError(await readError(response));
      return;
    }
    haptic("commit");
    await loadKeys(setKeys, setError);
  } catch {
    haptic("error");
    setError(LOAD_FAILED);
  } finally {
    setBusy(false);
  }
}

function readKeys(body: unknown): SavedPasskey[] {
  if (!isRecord(body) || !Array.isArray(body.credentials)) {
    return [];
  }
  return body.credentials.flatMap((row) => {
    if (!isRecord(row)) {
      return [];
    }
    if (typeof row.id !== "string" || typeof row.createdAt !== "string") {
      return [];
    }
    return [{ id: row.id, createdAt: row.createdAt }];
  });
}

function formatKeyDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Ключ";
  }
  return date.toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

async function readError(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  if (isRecord(body) && typeof body.error === "string" && body.error !== "") {
    return body.error;
  }
  return LOAD_FAILED;
}

function cancelledPasskey(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "NotAllowedError" || error.name === "AbortError")
  );
}
