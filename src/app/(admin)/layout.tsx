import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";

import { AdminShell } from "@/components/layout/admin-shell";
import { AppShellSkeleton } from "@/components/layout/app-shell-skeleton";
import { countUnreadNotifications } from "@/features/notifications/queries";
import { getUserPreferences } from "@/features/preferences/queries";
import { requireAdmin } from "@/lib/auth/dal";

export const instant = false;

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

async function AdminAuthenticatedShell({
  children,
}: {
  children: React.ReactNode;
}) {
  await io();
  const { profile } = await requireAdmin();
  const [unreadCount, preferences] = await Promise.all([
    countUnreadNotifications(),
    getUserPreferences(),
  ]);

  return (
    <AdminShell
      displayName={profile.display_name ?? profile.email}
      unreadCount={unreadCount}
      initialCollapsed={preferences.sidebar_collapsed}
    >
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AppShellSkeleton label="Loading admin" />}>
      <AdminAuthenticatedShell>{children}</AdminAuthenticatedShell>
    </Suspense>
  );
}
