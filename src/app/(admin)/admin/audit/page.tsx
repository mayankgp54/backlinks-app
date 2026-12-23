import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { LoadingState } from "@/components/states/loading-state";
import { AdminFilters } from "@/features/admin/components/admin-filters";
import { AdminPagination } from "@/features/admin/components/admin-pagination";
import { parseAdminFilters } from "@/features/admin/params";
import { listAuditLogs } from "@/features/admin/queries";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "Audit log",
};

async function AdminAuditContent({
  searchParams,
}: {
  searchParams: PageProps<"/admin/audit">["searchParams"];
}) {
  const filters = parseAdminFilters(await searchParams);
  const result = await listAuditLogs(filters);

  return (
    <>
      <PageHeader
        title="Audit log"
        description="Admin actions recorded for review."
      />
      <AdminFilters
        action="/admin/audit"
        filters={filters}
        searchLabel="Search action or entity"
      />
      {result.logs.length === 0 ? (
        <EmptyState
          title="No audit events yet"
          description="Approvals, account changes, and dispute decisions will appear here."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-border bg-background">
              <tr>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Actor</th>
                <th className="px-4 py-3 font-medium">Entity</th>
                <th className="px-4 py-3 font-medium">When</th>
              </tr>
            </thead>
            <tbody>
              {result.logs.map((log) => (
                <tr key={log.id} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">{log.action}</td>
                  <td className="px-4 py-3">{log.actor?.email ?? "Unknown admin"}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {log.entity_type}
                    {log.entity_id ? ` · ${log.entity_id}` : ""}
                  </td>
                  <td className="px-4 py-3">
                    {formatUtc(log.created_at)}
                    {log.ip_address ? ` · ${log.ip_address}` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AdminPagination
        path="/admin/audit"
        filters={filters}
        pageCount={result.pageCount}
      />
    </>
  );
}

export default function AdminAuditPage({
  searchParams,
}: PageProps<"/admin/audit">) {
  return (
    <Suspense fallback={<LoadingState label="Loading audit log" />}>
      <AdminAuditContent searchParams={searchParams} />
    </Suspense>
  );
}
