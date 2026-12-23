import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { Card } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { getMemberAnalytics } from "@/features/analytics/queries";

export const metadata: Metadata = {
  title: "Analytics",
};

async function AnalyticsContent() {
  const data = await getMemberAnalytics();

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Request volume, acceptance rate, and live or lost links from your real records."
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Requests" value={data.requestCount} />
        <StatCard label="Acceptance rate" value={`${data.acceptanceRate}%`} />
        <StatCard label="Live links" value={data.liveLinks} />
        <StatCard label="Lost links" value={data.lostLinks} />
      </div>
      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">CSV export</h2>
        <div className="flex flex-wrap gap-3">
          <a
            href="/api/analytics/export?kind=requests"
            className="text-sm font-medium text-primary"
          >
            Download requests CSV
          </a>
          <a
            href="/api/analytics/export?kind=links"
            className="text-sm font-medium text-primary"
          >
            Download links CSV
          </a>
        </div>
      </Card>
    </>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading analytics" />}>
      <AnalyticsContent />
    </Suspense>
  );
}
