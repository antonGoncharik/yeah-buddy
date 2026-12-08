import type { Metadata } from "next";
import { TermsScreen } from "@/_pages/legal/terms";
import { PUBLIC_FOOTER_TERMS } from "@/shared/lib/core";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: PUBLIC_FOOTER_TERMS,
  alternates: { canonical: "/legal/terms" },
  robots: { index: true, follow: true },
};

export default function TermsPage() {
  return <TermsScreen />;
}
