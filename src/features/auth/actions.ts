"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { isStaticAdminEmail } from "@/config/static-admin";
import { requireProfile, requireUser } from "@/lib/auth/dal";
import { ensureStaticAdmin } from "@/lib/auth/ensure-static-admin";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { safeInternalPath } from "@/lib/security/redirect";
import { getAppUrl, getPublicSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  profileSchema,
  registerSchema,
  resetPasswordSchema,
  settingsSchema,
} from "@/features/auth/validators";

export type ActionResult = {
  error?: string;
  success?: string;
};

async function getClientKey(prefix: string) {
  const headerStore = await headers();
  const ip =
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headerStore.get("x-real-ip") ??
    "unknown";
  return `${prefix}:${ip}`;
}

function missingConfig(): ActionResult {
  return {
    error:
      "Supabase is not configured. Add the project URL and public key to .env.local.",
  };
}

export async function registerAction(
  input: unknown,
): Promise<ActionResult> {
  if (!getPublicSupabaseEnv()) return missingConfig();

  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }

  const limit = await checkRateLimit(await getClientKey("register"), 5, 15 * 60 * 1000);
  if (!limit.allowed) {
    return { error: "Too many registration attempts. Try again later." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.displayName },
      emailRedirectTo: `${getAppUrl()}/auth/callback?next=/dashboard`,
    },
  });

  if (error) {
    if (/already registered|already exists|user already/i.test(error.message)) {
      return {
        error: "An account with this email already exists. Sign in instead.",
      };
    }
    return { error: error.message };
  }

  if (!data.user || (data.user.identities && data.user.identities.length === 0)) {
    return {
      error: "An account with this email already exists. Sign in instead.",
    };
  }

  redirect(`/verify-email?email=${encodeURIComponent(parsed.data.email)}`);
}

export async function loginAction(
  input: unknown,
  nextPath?: string,
): Promise<ActionResult> {
  if (!getPublicSupabaseEnv()) return missingConfig();

  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }

  const limit = await checkRateLimit(await getClientKey("login"), 8, 15 * 60 * 1000);
  if (!limit.allowed) {
    return { error: "Too many sign-in attempts. Try again later." };
  }

  if (isStaticAdminEmail(parsed.data.email)) {
    try {
      await ensureStaticAdmin({ resetPassword: true });
    } catch {
      return { error: "The admin account could not be prepared. Try again." };
    }
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    if (/invalid login|invalid credentials|email not confirmed/i.test(error.message)) {
      if (/email not confirmed/i.test(error.message)) {
        redirect("/verify-email");
      }
      return { error: "Email or password is incorrect." };
    }
    return { error: "Sign in failed. Check your details and try again." };
  }

  if (!data.user?.email_confirmed_at) {
    redirect("/verify-email");
  }

  redirect(safeInternalPath(nextPath));
}

export async function forgotPasswordAction(
  input: unknown,
): Promise<ActionResult> {
  if (!getPublicSupabaseEnv()) return missingConfig();

  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }

  const limit = await checkRateLimit(
    await getClientKey("forgot-password"),
    5,
    15 * 60 * 1000,
  );
  if (!limit.allowed) {
    return { error: "Too many reset attempts. Try again later." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${getAppUrl()}/auth/callback?next=/reset-password`,
  });

  if (error) {
    return { error: error.message };
  }

  return {
    success: "If that email is registered, a reset link is on its way.",
  };
}

export async function resetPasswordAction(
  input: unknown,
): Promise<ActionResult> {
  if (!getPublicSupabaseEnv()) return missingConfig();

  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }

  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { error: error.message };
  }

  redirect("/dashboard");
}

export async function resendVerificationAction(
  email?: string,
): Promise<ActionResult> {
  if (!getPublicSupabaseEnv()) return missingConfig();

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const targetEmail = data.user?.email ?? email;

  if (!targetEmail) {
    return { error: "Enter the email you used to register." };
  }

  const { error } = await supabase.auth.resend({
    type: "signup",
    email: targetEmail,
    options: {
      emailRedirectTo: `${getAppUrl()}/auth/callback?next=/dashboard`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  return { success: "Verification email sent." };
}

export async function signOutAction() {
  if (getPublicSupabaseEnv()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

export async function updateProfileAction(
  input: unknown,
): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }

  const { user } = await requireProfile();
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: parsed.data.displayName,
      bio: parsed.data.bio || null,
    })
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  return { success: "Profile updated." };
}

export async function updateSettingsAction(
  input: unknown,
): Promise<ActionResult> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }

  const { user } = await requireProfile();
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: parsed.data.displayName,
      email_notifications: parsed.data.emailNotifications,
    })
    .eq("id", user.id);

  if (error) {
    return { error: error.message };
  }

  return { success: "Settings saved." };
}

export async function changePasswordAction(
  input: unknown,
): Promise<ActionResult> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the form." };
  }

  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { error: error.message };
  }

  return { success: "Password updated." };
}
