import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";

import { AppShell } from "@/components/layout/app-shell";
import { AppShellSkeleton } from "@/components/layout/app-shell-skeleton";
import { countUnreadNotifications } from "@/features/notifications/queries";
import { getUserPreferences } from "@/features/preferences/queries";
import { requireProfile } from "@/lib/auth/dal";

export const instant = false;

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

async function AuthenticatedShell({
  children,
}: {
  children: React.ReactNode;
}) {
  await io();
  const { profile } = await requireProfile();
  const [unreadCount, preferences] = await Promise.all([
    countUnreadNotifications(),
    getUserPreferences(),
  ]);

  return (
    <AppShell
      displayName={profile.display_name ?? profile.email}
      isAdmin={profile.role === "admin"}
      unreadCount={unreadCount}
      initialCollapsed={preferences.sidebar_collapsed}
    >
      {children}
    </AppShell>
  );
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AppShellSkeleton label="Loading workspace" />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
