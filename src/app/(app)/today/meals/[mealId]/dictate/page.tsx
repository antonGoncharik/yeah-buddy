import { DictateMealPage } from "@/_pages/today/dictate/index.server";

export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ mealId: string }>;
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  return <DictateMealPage params={params} searchParams={searchParams} />;
}
