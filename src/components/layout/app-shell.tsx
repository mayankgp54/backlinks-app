"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu, PanelLeftClose, PanelLeftOpen, Store, X } from "lucide-react";

import { AppNavIcon } from "@/components/layout/app-nav-icons";
import { CommandPalette, CommandPaletteTrigger } from "@/components/layout/command-palette";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { adminNav, appNavGroups } from "@/config/navigation";
import { SignOutButton } from "@/features/auth/components/settings-forms";
import { saveSidebarAction } from "@/features/preferences/actions";
import { cn } from "@/lib/cn";

function NavLinks({
  onNavigate,
  isAdmin,
  collapsed,
}: {
  onNavigate?: () => void;
  isAdmin: boolean;
  collapsed?: boolean;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label="Application" className="flex flex-1 flex-col gap-5 overflow-y-auto p-3">
      {appNavGroups.map((group) => (
        <div key={group.label}>
          {collapsed ? null : (
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {group.label}
            </p>
          )}
          <div className="flex flex-col gap-1">
            {group.items.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  title={item.label}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    collapsed ? "justify-center px-2" : "",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  <AppNavIcon name={item.icon} className="h-4 w-4" />
                  {collapsed ? (
                    <span className="sr-only">{item.label}</span>
                  ) : (
                    <span className="flex-1">{item.label}</span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
      {isAdmin ? (
        <div>
          {collapsed ? null : (
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Admin
            </p>
          )}
          {adminNav.map((item) => {
            const active =
              pathname === "/admin" || pathname.startsWith("/admin/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                title={item.label}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  collapsed ? "justify-center px-2" : "",
                )}
                aria-current={active ? "page" : undefined}
              >
                <AppNavIcon name={item.icon} className="h-4 w-4" />
                {collapsed ? <span className="sr-only">{item.label}</span> : <span>{item.label}</span>}
              </Link>
            );
          })}
        </div>
      ) : null}
    </nav>
  );
}

export function AppShell({
  children,
  displayName,
  isAdmin,
  unreadCount = 0,
  initialCollapsed = false,
}: {
  children: React.ReactNode;
  displayName: string;
  isAdmin: boolean;
  unreadCount?: number;
  initialCollapsed?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(initialCollapsed);

  function toggleCollapsed() {
    setCollapsed((value) => {
      const next = !value;
      void saveSidebarAction(next);
      return next;
    });
  }

  return (
    <div className="min-h-full bg-background">
      <CommandPalette isAdmin={isAdmin} />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 hidden border-r border-border bg-sidebar md:flex md:flex-col",
          collapsed ? "w-20" : "w-64",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-3">
          <Logo href="/dashboard" compact={collapsed} />
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        <NavLinks isAdmin={isAdmin} collapsed={collapsed} />
        {collapsed ? null : (
          <div className="border-t border-border p-4">
            <p className="truncate text-sm font-medium text-foreground">
              {displayName}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {isAdmin ? "Admin account" : "Member account"}
            </p>
          </div>
        )}
      </aside>

      <div className={collapsed ? "md:pl-20" : "md:pl-64"}>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card px-4 md:hidden">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-2">
            <CommandPaletteTrigger />
            <ThemeToggle />
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-controls="app-drawer"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        <header className="sticky top-0 z-20 hidden h-16 items-center justify-end gap-2 border-b border-border bg-card/95 px-6 backdrop-blur md:flex">
          <CommandPaletteTrigger />
          <ThemeToggle />
          <Link
            href="/marketplace"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted"
          >
            <Store className="h-4 w-4" aria-hidden="true" />
            Find partners
          </Link>
          <Link
            href="/notifications"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border hover:bg-muted"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadCount > 0 ? (
              <span className="absolute -right-1 -top-1 rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">
                {unreadCount}
              </span>
            ) : null}
          </Link>
          <details className="relative">
            <summary className="flex h-10 cursor-pointer list-none items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">
              {displayName}
            </summary>
            <div className="absolute right-0 z-30 mt-2 w-52 rounded-xl border border-border bg-card p-2 shadow-lg">
              <Link href="/profile" className="block rounded-lg px-3 py-2 text-sm hover:bg-muted">
                Profile
              </Link>
              <Link href="/settings" className="block rounded-lg px-3 py-2 text-sm hover:bg-muted">
                Settings
              </Link>
              <div className="px-1 pt-1">
                <SignOutButton />
              </div>
            </div>
          </details>
        </header>

        {open ? (
          <div className="fixed inset-0 z-40 md:hidden">
            <button
              type="button"
              className="absolute inset-0 bg-foreground/40"
              aria-label="Close navigation"
              onClick={() => setOpen(false)}
            />
            <div
              id="app-drawer"
              className="relative flex h-full w-72 max-w-[85vw] flex-col bg-sidebar shadow-xl"
              role="dialog"
              aria-modal="true"
              aria-label="Application navigation"
            >
              <div className="flex h-16 items-center justify-between border-b border-border px-4">
                <Logo href="/dashboard" />
                <button
                  type="button"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border"
                  onClick={() => setOpen(false)}
                  aria-label="Close navigation"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <NavLinks
                isAdmin={isAdmin}
                onNavigate={() => setOpen(false)}
              />
              <div className="border-t border-border p-4">
                <SignOutButton />
              </div>
            </div>
          </div>
        ) : null}

        <main id="main-content" className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
