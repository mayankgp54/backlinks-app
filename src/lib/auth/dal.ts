import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { getPublicSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  role: "user" | "admin";
  status: "active" | "suspended" | "banned";
  email_notifications: boolean;
};

export const getAuthClaims = cache(async () => {
  if (!getPublicSupabaseEnv()) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) {
    return null;
  }
  return data.claims;
});

export const getCurrentUser = cache(async () => {
  const claims = await getAuthClaims();
  if (!claims?.sub) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return null;
  }
  return data.user;
});

export const getCurrentProfile = cache(async () => {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select(
      "id, email, display_name, avatar_url, bio, role, status, email_notifications",
    )
    .eq("id", user.id)
    .maybeSingle();

  return (data as Profile | null) ?? null;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth/signout");
  }
  if (!user.email_confirmed_at) {
    redirect("/verify-email");
  }
  return user;
}

export async function requireProfile() {
  const user = await requireUser();
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login");
  }
  if (profile.status !== "active") {
    redirect("/account-disabled");
  }

  return { user, profile };
}

export async function requireAdmin() {
  const session = await requireProfile();
  if (session.profile.role !== "admin") {
    redirect("/dashboard");
  }
  return session;
}
