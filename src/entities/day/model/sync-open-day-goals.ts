import { getUserSettings } from "@/entities/user/@x/day/index.server";
import { isCurrentPhaseDeload } from "@/entities/workout/@x/day/index.server";
import { shiftIsoDate } from "@/shared/lib/calendar";
import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";
import { WRITABLE_DAY_LOOKAHEAD } from "./dates";
import { dayFollowsSavedGoals, targetsForOpenDay } from "./open-day-goals";
import { getUserCalendarToday } from "./writable";

type OpenDayTargetRow = {
  id: string;
  date: string;
  is_training_day: boolean;
  target_protein: number;
  target_fat: number;
  target_carbs: number;
};

/** Rewrite today and the planning window from the saved rest and gym goals. */
export async function syncOpenDayGoals(userId: string): Promise<void> {
  const settings = await getUserSettings(userId);
  if (!settings) {
    return;
  }

  const today = await getUserCalendarToday(userId);
  const until = shiftIsoDate(today, WRITABLE_DAY_LOOKAHEAD);
  const supabase = createSupabaseServerClient();
  const listed = await supabase
    .from("days")
    .select(
      "id, date, is_training_day, target_protein, target_fat, target_carbs",
    )
    .eq("user_id", userId)
    .gte("date", today)
    .lte("date", until);

  if (listed.error) {
    throw listed.error;
  }

  const rows = (listed.data ?? []) as OpenDayTargetRow[];
  const gymEnabled = settings.gym_enabled !== false;
  const deload =
    gymEnabled && rows.some((row) => row.is_training_day)
      ? await isCurrentPhaseDeload(userId)
      : false;
  const rest = {
    protein: settings.rest_protein,
    fat: settings.rest_fat,
    carbs: settings.rest_carbs,
  };
  const training = {
    protein: settings.training_protein,
    fat: settings.training_fat,
    carbs: settings.training_carbs,
  };

  for (const row of rows) {
    const date = String(row.date).slice(0, 10);
    if (!dayFollowsSavedGoals(date, today)) {
      continue;
    }
    const dayType = row.is_training_day && gymEnabled ? "training" : "rest";
    const next = targetsForOpenDay({
      dayType,
      deload: dayType === "training" && deload,
      rest,
      training,
    });
    if (
      Number(row.target_protein) === next.protein &&
      Number(row.target_fat) === next.fat &&
      Number(row.target_carbs) === next.carbs
    ) {
      continue;
    }

    const updated = await supabase
      .from("days")
      .update({
        target_protein: next.protein,
        target_fat: next.fat,
        target_carbs: next.carbs,
      })
      .eq("id", row.id)
      .eq("user_id", userId);

    if (updated.error) {
      throw updated.error;
    }
  }
}
