import { notFound } from "next/navigation";
import { isDayType, isMealType, isMealVisible } from "@/entities/nutrition";
import { AppHeader } from "@/shared/ui/app-header";
import { AddMealItemScreen } from "@/widgets/day";

export default async function AddTemplateItemPage({
  params,
}: {
  params: Promise<{ dayType: string; mealType: string }>;
}) {
  const { dayType, mealType } = await params;
  if (
    !isDayType(dayType) ||
    !isMealType(mealType) ||
    !isMealVisible(mealType, dayType === "training")
  ) {
    notFound();
  }

  const backHref = `/settings/meals/${dayType}`;

  return (
    <div className="flex flex-col gap-4">
      <AppHeader title="Добавить" backHref={backHref} />
      <AddMealItemScreen
        foodHrefBase={`/settings/meals/${dayType}/${mealType}/add`}
        newFoodHref={`/food/new?dayType=${encodeURIComponent(dayType)}&mealType=${encodeURIComponent(mealType)}`}
      />
    </div>
  );
}
