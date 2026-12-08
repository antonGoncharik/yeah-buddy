import { AddMealScreen } from "@/_pages/today/add-meal/index.server";

export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ mealId: string }>;
  searchParams: Promise<{ date?: string | string[]; scan?: string | string[] }>;
}) {
  return <AddMealScreen params={params} searchParams={searchParams} />;
}
