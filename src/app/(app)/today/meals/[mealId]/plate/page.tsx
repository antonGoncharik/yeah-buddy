import { PlateMealPage } from "@/_pages/today/plate/index.server";

export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ mealId: string }>;
  searchParams: Promise<{
    date?: string | string[];
    chatDraft?: string | string[];
  }>;
}) {
  return <PlateMealPage params={params} searchParams={searchParams} />;
}
