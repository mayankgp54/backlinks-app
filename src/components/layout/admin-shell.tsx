"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";

import { CommandPalette, CommandPaletteTrigger } from "@/components/layout/command-palette";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { adminNavGroups } from "@/config/admin-navigation";
import { SignOutButton } from "@/features/auth/components/settings-forms";
import { saveSidebarAction } from "@/features/preferences/actions";
import { cn } from "@/lib/cn";

function AdminNavLinks({
  onNavigate,
  collapsed,
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin" className="flex flex-1 flex-col gap-5 overflow-y-auto p-3">
      {adminNavGroups.map((group) => (
        <div key={group.label}>
          {collapsed ? null : (
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {group.label}
            </p>
          )}
          <div className="flex flex-col gap-1">
            {group.items.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  title={item.label}
                  className={cn(
                    "flex items-center rounded-lg px-3 py-2 text-sm font-medium",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    collapsed ? "justify-center px-2" : "",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  {collapsed ? (
                    <span className="text-xs font-semibold">{item.label.slice(0, 1)}</span>
                  ) : (
                    <span>{item.label}</span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function AdminShell({
  children,
  displayName,
  unreadCount = 0,
  initialCollapsed = false,
}: {
  children: React.ReactNode;
  displayName: string;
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
      <CommandPalette isAdmin />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 hidden border-r border-border bg-sidebar md:flex md:flex-col",
          collapsed ? "w-20" : "w-64",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-3">
          <Logo href="/admin" compact={collapsed} />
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
        <AdminNavLinks collapsed={collapsed} />
        {collapsed ? null : (
          <div className="border-t border-border p-4">
            <p className="truncate text-sm font-medium text-foreground">{displayName}</p>
            <p className="mt-1 text-xs text-muted-foreground">Admin account</p>
          </div>
        )}
      </aside>

      <div className={collapsed ? "md:pl-20" : "md:pl-64"}>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card px-4 md:hidden">
          <Logo href="/admin" />
          <div className="flex items-center gap-2">
            <CommandPaletteTrigger />
            <ThemeToggle />
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-controls="admin-drawer"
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
              <Link
                href="/dashboard"
                className="block rounded-lg px-3 py-2 text-sm hover:bg-muted"
              >
                Member dashboard
              </Link>
              <Link
                href="/profile"
                className="block rounded-lg px-3 py-2 text-sm hover:bg-muted"
              >
                Profile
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
              id="admin-drawer"
              className="relative flex h-full w-72 max-w-[85vw] flex-col bg-sidebar shadow-xl"
              role="dialog"
              aria-modal="true"
              aria-label="Admin navigation"
            >
              <div className="flex h-16 items-center justify-between border-b border-border px-4">
                <Logo href="/admin" />
                <button
                  type="button"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border"
                  onClick={() => setOpen(false)}
                  aria-label="Close navigation"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <AdminNavLinks onNavigate={() => setOpen(false)} />
              <div className="border-t border-border p-4">
                <Link href="/dashboard" className="text-sm font-medium text-primary">
                  Member dashboard
                </Link>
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
