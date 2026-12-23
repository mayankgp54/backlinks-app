import { ensureStaticAdmin } from "@/lib/auth/ensure-static-admin";

export async function EnsureStaticAdmin() {
  try {
    await ensureStaticAdmin();
  } catch {
    // Login still works for other accounts if admin setup is unavailable.
  }

  return null;
}
