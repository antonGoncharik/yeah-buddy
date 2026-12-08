import { getBarbellPlayShareUrl } from "@/features/telegram/index.server";
import { PublicBarbellScreen } from "./public-barbell-screen";

export async function PublicBarbellPage() {
  const openUrl = await barbellOpenUrl();

  return (
    <main className="app-viewport-min flex flex-col items-center overflow-y-auto px-6 pt-[var(--app-safe-top)] pb-[var(--app-safe-bottom)]">
      <div className="my-auto w-full max-w-md py-8">
        <PublicBarbellScreen openUrl={openUrl} />
      </div>
    </main>
  );
}

async function barbellOpenUrl(): Promise<string | null> {
  try {
    return await getBarbellPlayShareUrl();
  } catch {
    return null;
  }
}
