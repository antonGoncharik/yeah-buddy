import type { Metadata } from "next";
import { PublicBarbellPage } from "@/_pages/share/public-barbell/index.server";
import { PUBLIC_BARBELL_PATH, publicBarbellCard } from "@/entities/share";
import { APP_NAME } from "@/shared/lib/core";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const card = publicBarbellCard();
  const title = `${card.name} — ${APP_NAME}`;
  return {
    title: { absolute: title },
    description: card.summary,
    alternates: { canonical: PUBLIC_BARBELL_PATH },
    openGraph: {
      title,
      description: card.summary,
      url: PUBLIC_BARBELL_PATH,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: card.summary,
    },
  };
}

export default function Page() {
  return <PublicBarbellPage />;
}
