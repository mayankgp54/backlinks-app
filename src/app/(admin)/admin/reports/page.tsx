import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { LoadingState } from "@/components/states/loading-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { AdminFilters } from "@/features/admin/components/admin-filters";
import { AdminPagination } from "@/features/admin/components/admin-pagination";
import { ReportActions } from "@/features/admin/components/report-actions";
import { parseAdminFilters } from "@/features/admin/params";
import { listAdminReports, listAdminStaff } from "@/features/admin/queries";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "Reports",
};

async function AdminReportsContent({
  searchParams,
}: {
  searchParams: PageProps<"/admin/reports">["searchParams"];
}) {
  const filters = parseAdminFilters(await searchParams);
  const [result, staff] = await Promise.all([
    listAdminReports(filters),
    listAdminStaff(),
  ]);

  return (
    <>
      <PageHeader
        title="Reports"
        description="Member reports about users and websites. Assign, add notes, and resolve."
      />
      <AdminFilters
        action="/admin/reports"
        filters={filters}
        searchLabel="Search reason"
        statuses={[
          { value: "open", label: "Open" },
          { value: "under_review", label: "Under review" },
          { value: "resolved", label: "Resolved" },
          { value: "dismissed", label: "Dismissed" },
        ]}
      />
      {result.reports.length === 0 ? (
        <EmptyState
          title="No reports"
          description="Reports submitted from website pages will appear here."
        />
      ) : (
        <div className="grid gap-4">
          {result.reports.map((report) => (
            <Card key={report.id}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{report.reason}</p>
                    <Badge>{report.status.replace("_", " ")}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    From {report.reporter?.email ?? "Unknown"} ·{" "}
                    {formatUtc(report.created_at)}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Target:{" "}
                    {report.reported_website
                      ? `${report.reported_website.name} (${report.reported_website.domain})`
                      : (report.reported_user?.email ?? "Unknown user")}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Assigned to {report.assignee?.email ?? "nobody"}
                  </p>
                  {report.description ? (
                    <p className="mt-2 text-sm leading-6">{report.description}</p>
                  ) : null}
                </div>
                <div className="w-full max-w-sm">
                  <ReportActions
                    key={`${report.id}-${report.status}-${report.assigned_to ?? ""}`}
                    report={report}
                    staff={staff}
                  />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <AdminPagination
        path="/admin/reports"
        filters={filters}
        pageCount={result.pageCount}
      />
    </>
  );
}

export default function AdminReportsPage({
  searchParams,
}: PageProps<"/admin/reports">) {
  return (
    <Suspense fallback={<LoadingState label="Loading reports" />}>
      <AdminReportsContent searchParams={searchParams} />
    </Suspense>
  );
}
