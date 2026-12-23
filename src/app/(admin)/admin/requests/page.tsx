import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { LoadingState } from "@/components/states/loading-state";
import { Badge } from "@/components/ui/badge";
import { AdminFilters } from "@/features/admin/components/admin-filters";
import { AdminPagination } from "@/features/admin/components/admin-pagination";
import { parseAdminFilters } from "@/features/admin/params";
import { listAdminRequests } from "@/features/admin/queries";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "Admin requests",
};

async function AdminRequestsContent({
  searchParams,
}: {
  searchParams: PageProps<"/admin/requests">["searchParams"];
}) {
  const filters = parseAdminFilters(await searchParams);
  const result = await listAdminRequests(filters);

  return (
    <>
      <PageHeader
        title="Requests"
        description="Review placement requests and open a request to see its status history."
      />
      <AdminFilters
        action="/admin/requests"
        filters={filters}
        searchLabel="Search anchor text"
        statuses={[
          { value: "pending", label: "Pending" },
          { value: "accepted", label: "Accepted" },
          { value: "published", label: "Published" },
          { value: "verified", label: "Verified" },
          { value: "completed", label: "Completed" },
          { value: "disputed", label: "Disputed" },
          { value: "rejected", label: "Rejected" },
          { value: "cancelled", label: "Cancelled" },
        ]}
      />
      {result.requests.length === 0 ? (
        <EmptyState
          title="No requests found"
          description="Try a different search or status filter."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-border bg-background">
              <tr>
                <th className="px-4 py-3 font-medium">Anchor</th>
                <th className="px-4 py-3 font-medium">Sites</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody>
              {result.requests.map((request) => (
                <tr key={request.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/requests/${request.id}`}
                      className="font-medium text-primary"
                    >
                      {request.anchor_text}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {request.requester_site?.domain ?? "Requester"} →{" "}
                    {request.target_site?.domain ?? "Target"}
                  </td>
                  <td className="px-4 py-3">
                    <Badge>{request.status}</Badge>
                  </td>
                  <td className="px-4 py-3">{formatUtc(request.updated_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AdminPagination
        path="/admin/requests"
        filters={filters}
        pageCount={result.pageCount}
      />
    </>
  );
}

export default function AdminRequestsPage({
  searchParams,
}: PageProps<"/admin/requests">) {
  return (
    <Suspense fallback={<LoadingState label="Loading requests" />}>
      <AdminRequestsContent searchParams={searchParams} />
    </Suspense>
  );
}
