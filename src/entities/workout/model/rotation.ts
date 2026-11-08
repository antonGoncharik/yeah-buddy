import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

import { pickNextTemplate } from "./rotation-pick";
import { ensureWorkoutSettings } from "./settings";
import type { RotationPatch } from "./template-schema";
import { listActiveTemplates, listTemplates } from "./template-store";
import type { WorkoutTemplateDetail } from "./types/macro";

export async function saveRotation(
  userId: string,
  patch: RotationPatch,
): Promise<WorkoutTemplateDetail[]> {
  const supabase = createSupabaseServerClient();
  for (const item of patch.rotation) {
    const updated = await supabase
      .from("workout_templates")
      .update({
        sort_order: item.sort_order,
        is_active: item.is_active,
      })
      .eq("user_id", userId)
      .eq("id", item.id);

    if (updated.error) {
      throw updated.error;
    }
  }

  return listTemplates(userId);
}

export async function getNextTemplate(
  userId: string,
  phaseId: string | null,
): Promise<WorkoutTemplateDetail | null> {
  const [templates, settings, lastId] = await Promise.all([
    listActiveTemplates(userId),
    ensureWorkoutSettings(userId),
    getLastTemplateId(userId, phaseId),
  ]);

  return pickNextTemplate(templates, settings.skip_template_ids, lastId);
}

export { pickNextTemplate, templateAfter } from "./rotation-pick";

export async function getLastTemplateId(
  userId: string,
  phaseId: string | null,
): Promise<string | null> {
  const supabase = createSupabaseServerClient();
  let query = supabase
    .from("workout_sessions")
    .select("template_id")
    .eq("user_id", userId)
    .eq("status", "completed")
    .not("template_id", "is", null)
    .order("session_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1);

  if (phaseId) {
    query = query.eq("phase_id", phaseId);
  }

  const last = await query.maybeSingle();
  if (last.error) {
    throw last.error;
  }

  if (!last.data?.template_id) {
    return null;
  }

  return String(last.data.template_id);
}
