import "server-only";

import { createClient } from "@supabase/supabase-js";

import { getServiceRoleKey, requirePublicSupabaseEnv } from "@/lib/supabase/env";

export function createAdminClient() {
  const { url } = requirePublicSupabaseEnv();
  const serviceRoleKey = getServiceRoleKey();

  if (!serviceRoleKey) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY.");
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
