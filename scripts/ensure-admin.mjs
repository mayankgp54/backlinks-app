import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

const STATIC_ADMIN_EMAIL = "admin@linkbridge.local";
const STATIC_ADMIN_PASSWORD = "AdminPanel1";
const STATIC_ADMIN_NAME = "LinkBridge Admin";

function loadEnvFile(fileName) {
  const filePath = resolve(process.cwd(), fileName);
  if (!existsSync(filePath)) return;
  const raw = readFileSync(filePath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const index = line.indexOf("=");
    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(".env");
loadEnvFile(".env.local");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceRoleKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.",
  );
  process.exit(1);
}

const admin = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function findUserByEmail(email) {
  const { data: profile } = await admin
    .from("profiles")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (profile?.id) {
    return { id: profile.id };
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
    if (match) return match;
    if (data.users.length < 100) return null;
    page += 1;
  }
  return null;
}

async function ensureAdmin() {
  const existing = await findUserByEmail(STATIC_ADMIN_EMAIL);
  let userId = existing?.id ?? null;

  if (existing) {
    const { error } = await admin.auth.admin.updateUserById(existing.id, {
      password: STATIC_ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { display_name: STATIC_ADMIN_NAME },
    });
    if (error) throw error;
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email: STATIC_ADMIN_EMAIL,
      password: STATIC_ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { display_name: STATIC_ADMIN_NAME },
    });
    if (error) throw error;
    userId = data.user?.id ?? null;
  }

  if (!userId) {
    throw new Error("The admin auth user could not be created.");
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

  console.log("Static admin account is ready.");
  console.log(`Email: ${STATIC_ADMIN_EMAIL}`);
  console.log(`Password: ${STATIC_ADMIN_PASSWORD}`);
  console.log("Open /admin after signing in.");
}

ensureAdmin().catch((error) => {
  console.error(error instanceof Error ? error.message : "Admin seed failed.");
  process.exit(1);
});
