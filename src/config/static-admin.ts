export const STATIC_ADMIN_EMAIL = "admin@linkbridge.local";
export const STATIC_ADMIN_NAME = "LinkBridge Admin";

export function isStaticAdminEmail(email: string | null | undefined) {
  return email?.trim().toLowerCase() === STATIC_ADMIN_EMAIL;
}
