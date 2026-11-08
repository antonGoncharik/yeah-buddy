import {
  DEFAULT_REST_MACRO_GOALS,
  DEFAULT_TRAINING_MACRO_GOALS,
} from "@/entities/nutrition/@x/user";
import type { FirstStartKind } from "@/shared/lib/core";
import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

import type { User } from "./user-types";

export type TelegramProfile = {
  id: number;
  username?: string | null;
  first_name?: string | null;
  language_code?: string | null;
};

export type UserCreateAttribution = {
  kind: FirstStartKind;
  ref: string;
};

export async function upsertTelegramUser(
  telegramUser: TelegramProfile,
  attribution?: UserCreateAttribution | null,
): Promise<{ user: User; created: boolean }> {
  const supabase = createSupabaseServerClient();
  const profile = {
    username: telegramUser.username,
    first_name: telegramUser.first_name,
    language_code: telegramUser.language_code,
  };

  const existing = await supabase
    .from("users")
    .select("*")
    .eq("telegram_id", telegramUser.id)
    .maybeSingle();

  if (existing.error) {
    throw existing.error;
  }

  let userRow = existing.data;
  let created = false;

  if (!userRow) {
    const inserted = await supabase
      .from("users")
      .insert({
        telegram_id: telegramUser.id,
        ...profile,
        ...(attribution
          ? {
              first_start_kind: attribution.kind,
              first_start_ref: attribution.ref.slice(0, 200),
            }
          : {}),
      })
      .select("*")
      .single();

    if (inserted.error) {
      if (inserted.error.code === "23505") {
        const raced = await supabase
          .from("users")
          .select("*")
          .eq("telegram_id", telegramUser.id)
          .single();

        if (raced.error || !raced.data) {
          throw raced.error ?? new Error("User lookup failed");
        }

        userRow = raced.data;
      } else {
        throw inserted.error;
      }
    } else {
      userRow = inserted.data;
      created = true;
    }
  }

  if (!userRow) {
    throw new Error("User lookup failed");
  }

  const updated = await supabase
    .from("users")
    .update(profile)
    .eq("id", userRow.id)
    .select("*")
    .single();

  if (updated.error || !updated.data) {
    throw updated.error ?? new Error("User update failed");
  }

  const settings = await supabase
    .from("user_settings")
    .select("user_id")
    .eq("user_id", updated.data.id)
    .maybeSingle();

  if (settings.error) {
    throw settings.error;
  }

  if (!settings.data) {
    const insertedSettings = await supabase.from("user_settings").insert({
      user_id: updated.data.id,
      rest_protein: DEFAULT_REST_MACRO_GOALS.protein,
      rest_fat: DEFAULT_REST_MACRO_GOALS.fat,
      rest_carbs: DEFAULT_REST_MACRO_GOALS.carbs,
      training_protein: DEFAULT_TRAINING_MACRO_GOALS.protein,
      training_fat: DEFAULT_TRAINING_MACRO_GOALS.fat,
      training_carbs: DEFAULT_TRAINING_MACRO_GOALS.carbs,
    });

    if (insertedSettings.error && insertedSettings.error.code !== "23505") {
      throw insertedSettings.error;
    }
  }

  return { user: mapUser(updated.data), created };
}

function mapUser(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    telegram_id: Number(row.telegram_id),
    username: toNullableString(row.username),
    first_name: toNullableString(row.first_name),
    language_code: toNullableString(row.language_code),
    is_active: Boolean(row.is_active),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function toNullableString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  return value;
}
