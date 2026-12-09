import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

import { type DayWithMeals, mapDayWithMeals } from "./map";

export async function getDayByDate(
  userId: string,
  date: string,
): Promise<DayWithMeals | null> {
  const supabase = createSupabaseServerClient();
  const result = await supabase
    .from("days")
    .select(
      `
      *,
      meals (
        *,
        meal_items (
          *,
          foods (
            default_portion_g,
            default_portion_label
          )
        )
      )
    `,
    )
    .eq("user_id", userId)
    .eq("date", date)
    .maybeSingle();

  if (result.error) {
    throw result.error;
  }

  if (!result.data) {
    return null;
  }

  return mapDayWithMeals(result.data as Record<string, unknown>);
}

export async function dateHasDay(
  userId: string,
  date: string,
): Promise<boolean> {
  const supabase = createSupabaseServerClient();
  const result = await supabase
    .from("days")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("date", date);

  if (result.error) {
    throw result.error;
  }

  return (result.count ?? 0) > 0;
}

export async function markDayCaughtUp(
  userId: string,
  dayId: string,
): Promise<void> {
  const supabase = createSupabaseServerClient();
  const updated = await supabase
    .from("days")
    .update({ caught_up: true })
    .eq("id", dayId)
    .eq("user_id", userId)
    .eq("caught_up", false);

  if (updated.error) {
    throw updated.error;
  }
}
