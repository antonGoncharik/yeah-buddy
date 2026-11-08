import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { getServerEnv } from "@/shared/config/index.server";

export function createSupabaseServerClient(): SupabaseClient {
  const env = getServerEnv();

  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
