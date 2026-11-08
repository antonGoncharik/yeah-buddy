import { redirect } from "next/navigation";
import {
  getGeminiDictateApiKey,
  getGeminiPlateApiKey,
  getGeminiTextApiKey,
} from "@/entities/ai";
import {
  isIsoDate,
  isWritableDayDate,
  todayHomeHref,
  withDateQuery,
} from "@/entities/day";
import { resolveRequestToday } from "@/entities/day/index.server";

import { AppHeader } from "@/shared/ui/app-header";
import { AddMealItemScreen } from "@/widgets/day";

export default async function AddMealItemPage({
  params,
  searchParams,
}: {
  params: Promise<{ mealId: string }>;
  searchParams: Promise<{ date?: string | string[]; scan?: string | string[] }>;
}) {
  const { mealId } = await params;
  const query = await searchParams;
  const date = readDate(query.date);
  const today = await resolveRequestToday();
  const homeHref = todayHomeHref(date, today);

  if (date && !isWritableDayDate(date, today)) {
    redirect(homeHref);
  }

  return (
    <div className="flex flex-col gap-4">
      <AppHeader title="Добавить" backHref={homeHref} />
      <AddMealItemScreen
        foodHrefBase={withDateQuery(`/today/meals/${mealId}/add`, date, today)}
        newFoodHref={withDateQuery(
          `/food/new?mealId=${encodeURIComponent(mealId)}`,
          date,
          today,
        )}
        lumpHrefBase={withDateQuery(
          `/today/meals/${mealId}/add/lump`,
          date,
          today,
        )}
        plateHref={
          getGeminiPlateApiKey()
            ? withDateQuery(`/today/meals/${mealId}/plate`, date, today)
            : undefined
        }
        dictateHref={
          getGeminiDictateApiKey()
            ? withDateQuery(`/today/meals/${mealId}/dictate`, date, today)
            : undefined
        }
        aiText={Boolean(getGeminiTextApiKey())}
        quickAdd={{
          mealId,
          date: date ?? today,
          doneHref: homeHref,
        }}
        startScan={query.scan === "1"}
      />
    </div>
  );
}

function readDate(value: string | string[] | undefined): string | null {
  if (typeof value !== "string" || !isIsoDate(value)) {
    return null;
  }

  return value;
}
