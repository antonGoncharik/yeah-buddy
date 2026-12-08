import { notFound } from "next/navigation";
import {
  programStartPayload,
  publicProgramCards,
  publicProgramIdFromSlug,
  publicProgramPath,
} from "@/entities/share";
import {
  landingCtaPath,
  publicBotChatUrl,
} from "@/features/telegram/index.server";
import { getServerEnv } from "@/shared/config/index.server";
import { PUBLIC_PROGRAMS_INDEX_TITLE } from "@/shared/lib/core";
import { breadcrumbJsonLd } from "@/shared/lib/seo";
import { PublicProgramScreen } from "./public-program-screen";

export async function PublicProgramPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const id = publicProgramIdFromSlug(slug);
  if (!id) {
    notFound();
  }

  const card = publicProgramCards().find((item) => item.id === id);
  const openUrl = landingCtaPath(`program_${id}`);
  let qrUrl: string | null = null;
  try {
    qrUrl = publicBotChatUrl(getServerEnv(), programStartPayload(id));
  } catch {
    qrUrl = null;
  }
  const jsonLd = breadcrumbJsonLd([
    { name: "Главная", path: "/" },
    { name: PUBLIC_PROGRAMS_INDEX_TITLE, path: "/p" },
    { name: card?.name ?? "Программа", path: publicProgramPath(id) },
  ]);

  return (
    <main className="app-viewport-min flex flex-col items-center overflow-y-auto px-6 pt-[var(--app-safe-top)] pb-[var(--app-safe-bottom)]">
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      <div className="my-auto w-full max-w-md py-8">
        <PublicProgramScreen id={id} openUrl={openUrl} qrUrl={qrUrl} />
      </div>
    </main>
  );
}
