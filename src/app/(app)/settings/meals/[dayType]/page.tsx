import { notFound } from "next/navigation";

import { MealTemplateScreen } from "@/_pages/settings/meal-template";
import { isDayType } from "@/entities/nutrition";

export default async function MealTemplatePage({
  params,
}: {
  params: Promise<{ dayType: string }>;
}) {
  const { dayType } = await params;
  if (!isDayType(dayType)) {
    notFound();
  }

  return <MealTemplateScreen dayType={dayType} />;
}
