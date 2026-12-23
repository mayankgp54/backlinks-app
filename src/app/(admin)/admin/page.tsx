import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { DashboardCharts } from "@/features/dashboard/components/dashboard-charts";
import {
  getAdminDashboardCharts,
  getAdminStats,
  listRecentAuditLogs,
} from "@/features/admin/queries";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "Admin dashboard",
};

async function AdminDashboardContent() {
  const [stats, charts, recent] = await Promise.all([
    getAdminStats(),
    getAdminDashboardCharts(),
    listRecentAuditLogs(),
  ]);

  const cards = [
    { label: "Users", value: stats.users, href: "/admin/users" },
    { label: "Websites", value: stats.websites, href: "/admin/websites" },
    {
      label: "Pending approvals",
      value: stats.pendingWebsites,
      href: "/admin/websites?status=pending",
    },
    { label: "Requests", value: stats.requests, href: "/admin/requests" },
    { label: "Live links", value: stats.liveLinks, href: "/admin/links?status=live" },
    { label: "Lost links", value: stats.lostLinks, href: "/admin/links?status=lost" },
    { label: "Open reports", value: stats.openReports, href: "/admin/reports" },
    { label: "Disputes", value: stats.disputedRequests, href: "/admin/disputes" },
  ];

  return (
    <>
      <PageHeader
        title="Admin dashboard"
        description="Users, websites, requests, and link health across LinkBridge."
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <StatCard
            key={card.label}
            label={card.label}
            value={card.value}
            href={card.href}
          />
        ))}
      </div>
      <DashboardCharts
        requestStatus={charts.requestStatus}
        websiteStatus={charts.websiteStatus}
        linkHealth={charts.linkHealth}
      />
      <Card>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Recent activity</h2>
          <Link href="/admin/audit" className="text-sm font-medium text-primary">
            View audit log
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-muted-foreground">No admin actions yet.</p>
        ) : (
          <ul className="space-y-3">
            {recent.map((log) => (
              <li key={log.id} className="border-t border-border pt-3 first:border-t-0 first:pt-0">
                <p className="text-sm font-medium">{log.action}</p>
                <p className="text-sm text-muted-foreground">
                  {log.actor?.email ?? "Unknown admin"} · {formatUtc(log.created_at)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading admin dashboard" />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
