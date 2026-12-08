import { mapSettings } from "@/entities/user/@x/ai";

import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

export async function readAssistantProfile(userId: string) {
  const supabase = createSupabaseServerClient();
  const result = await supabase
    .from("user_settings")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (result.error || !result.data) {
    return null;
  }
  return mapSettings(result.data as Record<string, unknown>);
}
