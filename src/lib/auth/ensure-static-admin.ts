import "server-only";

import {
  STATIC_ADMIN_EMAIL,
  STATIC_ADMIN_NAME,
} from "@/config/static-admin";
import { STATIC_ADMIN_PASSWORD } from "@/config/static-admin-secret";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPublicSupabaseEnv, getServiceRoleKey } from "@/lib/supabase/env";

type EnsureOptions = {
  resetPassword?: boolean;
};

let inFlight: Promise<void> | null = null;

async function findUserIdByEmail(
  admin: ReturnType<typeof createAdminClient>,
  email: string,
) {
  const { data: profile } = await admin
    .from("profiles")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (profile?.id) {
    return profile.id as string;
  }

  let page = 1;
  while (page <= 20) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 100,
    });
    if (error) throw error;
    const match = data.users.find(
      (user) => user.email?.toLowerCase() === email.toLowerCase(),
    );
    if (match) return match.id;
    if (data.users.length < 100) return null;
    page += 1;
  }

  return null;
}

async function runEnsureStaticAdmin(options: EnsureOptions) {
  if (!getPublicSupabaseEnv() || !getServiceRoleKey()) {
    return;
  }

  const admin = createAdminClient();
  let userId = await findUserIdByEmail(admin, STATIC_ADMIN_EMAIL);

  if (userId) {
    const { error } = await admin.auth.admin.updateUserById(userId, {
      email_confirm: true,
      user_metadata: { display_name: STATIC_ADMIN_NAME },
      ...(options.resetPassword ? { password: STATIC_ADMIN_PASSWORD } : {}),
    });
    if (error) throw error;
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email: STATIC_ADMIN_EMAIL,
      password: STATIC_ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { display_name: STATIC_ADMIN_NAME },
    });

    if (error) {
      userId = await findUserIdByEmail(admin, STATIC_ADMIN_EMAIL);
      if (!userId) throw error;
    } else {
      userId = data.user?.id ?? null;
    }
  }

  if (!userId) {
    throw new Error("The static admin account could not be created.");
  }

  const { error: profileError } = await admin.from("profiles").upsert(
    {
      id: userId,
      email: STATIC_ADMIN_EMAIL,
      display_name: STATIC_ADMIN_NAME,
      role: "admin",
      status: "active",
    },
    { onConflict: "id" },
  );

  if (profileError) throw profileError;
}

export async function ensureStaticAdmin(options: EnsureOptions = {}) {
  if (inFlight) {
    await inFlight;
    if (!options.resetPassword) return;
  }

  inFlight = runEnsureStaticAdmin(options).finally(() => {
    inFlight = null;
  });

  await inFlight;
}
