import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";

import { requirePublicSupabaseEnv } from "@/lib/supabase/env";

export async function createClient() {
  await io();
  const cookieStore = await cookies();
  const { url, key } = requirePublicSupabaseEnv();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component. Proxy refreshes the session.
        }
      },
    },
  });
}
