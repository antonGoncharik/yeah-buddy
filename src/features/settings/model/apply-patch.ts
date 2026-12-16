import { syncOpenDayGoals } from "@/entities/day/index.server";
import { assertGoalSettingsAllowed } from "@/entities/nutrition";
import {
  answerPauseReturn,
  savePause,
} from "@/entities/retention/index.server";
import type { UserSettings } from "@/entities/user";
import {
  getUserSettings,
  type SettingsInput,
  saveUserSettings,
} from "@/entities/user/index.server";
import { resetReminderDayMarks } from "@/shared/lib/telegram/index.server";

function goalFromPatch(
  data: Record<string, unknown>,
): "lose" | "keep" | "gain" | null | undefined {
  if (!("goal" in data)) {
    return undefined;
  }
  const goal = data.goal;
  if (goal === "lose" || goal === "keep" || goal === "gain" || goal === null) {
    return goal;
  }
  return undefined;
}

export async function applySettingsPatch(
  userId: string,
  data: SettingsInput,
): Promise<UserSettings> {
  const patch = data as Record<string, unknown>;
  const nextGoal = goalFromPatch(patch);
  if (nextGoal === "lose") {
    const current = await getUserSettings(userId);
    assertGoalSettingsAllowed({
      goal: "lose",
      height_cm:
        (typeof patch.height_cm === "number" || patch.height_cm === null
          ? patch.height_cm
          : null) ??
        current?.height_cm ??
        null,
      body_weight_kg: null,
      birth_year:
        (typeof patch.birth_year === "number" || patch.birth_year === null
          ? patch.birth_year
          : null) ??
        current?.birth_year ??
        null,
    });
  }

  if ("pause_days" in data) {
    return savePause(userId, data.pause_days);
  }
  if ("pause_return" in data) {
    return answerPauseReturn(userId, data.pause_return);
  }

  const before = await getUserSettings(userId);
  const patchReminders =
    "reminders_enabled" in data ? data.reminders_enabled : undefined;
  const enablingReminders =
    patchReminders === true && before?.reminders_enabled === false;
  const settings = await saveUserSettings(userId, data);
  if (enablingReminders) {
    await resetReminderDayMarks(userId);
  }
  if (patchHasMacroGoals(data)) {
    await syncOpenDayGoals(userId);
  }
  return settings;
}

function patchHasMacroGoals(data: SettingsInput): boolean {
  const record = data as Record<string, unknown>;
  return (
    typeof record.rest_protein === "number" &&
    typeof record.rest_fat === "number" &&
    typeof record.rest_carbs === "number" &&
    typeof record.training_protein === "number" &&
    typeof record.training_fat === "number" &&
    typeof record.training_carbs === "number"
  );
}
