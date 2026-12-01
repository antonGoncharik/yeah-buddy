import Link from "next/link";
import {
  APP_NAME,
  PUBLIC_FOOTER_CONTACT,
  PUBLIC_FOOTER_PRIVACY,
  PUBLIC_FOOTER_TERMS,
} from "@/shared/lib/core";

export function PublicSiteFooter() {
  return (
    <footer className="w-full border-t border-border/50 pt-8 text-sm text-muted-foreground">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <p className="font-semibold text-foreground">{APP_NAME}</p>
        <nav className="flex flex-wrap gap-x-5 gap-y-2">
          <Link
            href="/legal/privacy"
            className="transition-colors hover:text-foreground"
          >
            {PUBLIC_FOOTER_PRIVACY}
          </Link>
          <Link
            href="/legal/terms"
            className="transition-colors hover:text-foreground"
          >
            {PUBLIC_FOOTER_TERMS}
          </Link>
          <a
            href={PUBLIC_FOOTER_CONTACT.href}
            className="transition-colors hover:text-foreground"
          >
            {PUBLIC_FOOTER_CONTACT.label}
          </a>
        </nav>
      </div>
      <p className="mt-4 max-w-xl text-xs leading-relaxed">
        Дневник питания и тренировок в Telegram. Это не медицинская рекомендация
        — цели и нагрузку выбираешь сам.
      </p>
    </footer>
  );
}
