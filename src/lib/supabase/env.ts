import { readEnv } from "@/lib/env";

function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function getPublicSupabaseEnv() {
  const url = readEnv(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key =
    readEnv(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) ??
    readEnv(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  if (!url || !key || !isValidHttpUrl(url)) {
    return null;
  }

  return { url, key };
}

export function requirePublicSupabaseEnv() {
  const env = getPublicSupabaseEnv();
  if (!env) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL and a publishable or anon key.",
    );
  }
  return env;
}

export function getServiceRoleKey() {
  return readEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function getAppUrl() {
  const configured = readEnv(process.env.NEXT_PUBLIC_APP_URL)?.replace(
    /\/$/,
    "",
  );
  if (configured && isValidHttpUrl(configured)) {
    return new URL(configured).origin;
  }
  if (process.env.NODE_ENV === "production") {
    return "https://zintool.com";
  }
  return "http://localhost:3000";
}
