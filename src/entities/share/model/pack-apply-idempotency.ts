import { createSupabaseServerClient } from "@/shared/lib/supabase/index.server";

export async function claimPackApplication(
  userId: string,
  packToken: string,
): Promise<"new" | "already"> {
  const supabase = createSupabaseServerClient();
  const inserted = await supabase.from("pack_applications").insert({
    user_id: userId,
    pack_token: packToken,
  });

  if (!inserted.error) {
    return "new";
  }

  if (inserted.error.code === "23505") {
    return "already";
  }

  throw inserted.error;
}

export async function releasePackApplication(
  userId: string,
  packToken: string,
): Promise<void> {
  const supabase = createSupabaseServerClient();
  const deleted = await supabase
    .from("pack_applications")
    .delete()
    .eq("user_id", userId)
    .eq("pack_token", packToken);

  if (deleted.error) {
    throw deleted.error;
  }
}
