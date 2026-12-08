import type { Metadata } from "next";
import { PublicProgramPage } from "@/_pages/share/public-program/index.server";
import { publicProgramCards, publicProgramPath } from "@/entities/share";
import { APP_NAME } from "@/shared/lib/core";

export const revalidate = 86400;

export function generateStaticParams(): Array<{ slug: string }> {
  return publicProgramCards().map((card) => ({ slug: card.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const card = publicProgramCards().find((item) => item.slug === slug);
  if (!card) {
    return {
      title: "Программа",
      robots: { index: false, follow: false },
    };
  }

  const title = `${card.name} — ${APP_NAME}`;
  const path = publicProgramPath(card.id);

  return {
    title: { absolute: title },
    description: card.summary,
    alternates: { canonical: path },
    openGraph: {
      title,
      description: card.summary,
      url: path,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: card.summary,
    },
  };
}

export default function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <PublicProgramPage params={params} />;
}
