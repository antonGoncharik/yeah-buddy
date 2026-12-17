"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { requestOverlayBack } from "@/shared/lib/navigation";
import { loadTelegramWebApp } from "@/shared/lib/telegram";
import { TelegramBackButton } from "@/shared/ui/telegram-back-button";

const backControlClass =
  "flex size-11 items-center justify-center rounded-xl text-foreground transition-[background-color,transform] duration-200 ease-[var(--ease-out-soft)] hover:bg-muted active:scale-95";

/** One back control: Telegram chrome when available, in-app chevron otherwise. */
export function AppHeaderBack({
  href,
  onBack,
}: {
  href?: string;
  onBack?: () => void;
}) {
  const [telegramBack, setTelegramBack] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void loadTelegramWebApp().then((webApp) => {
      const back = (webApp as { BackButton?: { isVisible?: boolean } })
        .BackButton;
      // Child effect calls show() first. Hide the chevron only when that
      // actually stuck — an old client or a plain browser keeps BackButton
      // but never paints it.
      if (!cancelled && back?.isVisible) {
        setTelegramBack(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  let control = null;
  if (!telegramBack && onBack != null) {
    control = (
      <button
        type="button"
        className={backControlClass}
        aria-label="Назад"
        onClick={() => {
          if (requestOverlayBack()) {
            return;
          }
          onBack();
        }}
      >
        <ChevronLeft className="size-6" />
      </button>
    );
  } else if (!telegramBack && href != null) {
    control = (
      <Link
        href={href}
        className={backControlClass}
        aria-label="Назад"
        onClick={(event) => {
          if (requestOverlayBack()) {
            event.preventDefault();
          }
        }}
      >
        <ChevronLeft className="size-6" />
      </Link>
    );
  }

  return (
    <>
      <TelegramBackButton href={href} onBack={onBack} />
      {control}
    </>
  );
}
