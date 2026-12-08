import type { Metadata } from "next";
import { PrivacyScreen } from "@/_pages/legal/privacy";
import { PUBLIC_FOOTER_PRIVACY } from "@/shared/lib/core";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: PUBLIC_FOOTER_PRIVACY,
  alternates: { canonical: "/legal/privacy" },
  robots: { index: true, follow: true },
};

export default function PrivacyPage() {
  return <PrivacyScreen />;
}
