import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { LoadingState } from "@/components/states/loading-state";
import { AdminFilters } from "@/features/admin/components/admin-filters";
import { AdminPagination } from "@/features/admin/components/admin-pagination";
import { parseAdminFilters } from "@/features/admin/params";
import { listAdminWebsites } from "@/features/admin/queries";
import { WebsiteStatusBadge } from "@/features/websites/components/status-badge";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "Admin websites",
};

async function AdminWebsitesContent({
  searchParams,
}: {
  searchParams: PageProps<"/admin/websites">["searchParams"];
}) {
  const filters = parseAdminFilters(await searchParams);
  const result = await listAdminWebsites(filters);

  return (
    <>
      <PageHeader
        title="Websites"
        description="Review listings, verification, and approval status."
      />
      <AdminFilters
        action="/admin/websites"
        filters={filters}
        searchLabel="Search name or domain"
        statuses={[
          { value: "unverified", label: "Unverified" },
          { value: "pending", label: "Pending" },
          { value: "approved", label: "Approved" },
          { value: "rejected", label: "Rejected" },
        ]}
      />
      {result.websites.length === 0 ? (
        <EmptyState
          title="No websites found"
          description="Try a different search or status filter."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-border bg-background">
              <tr>
                <th className="px-4 py-3 font-medium">Website</th>
                <th className="px-4 py-3 font-medium">Owner</th>
                <th className="px-4 py-3 font-medium">Verified</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Submitted</th>
              </tr>
            </thead>
            <tbody>
              {result.websites.map((website) => (
                <tr key={website.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/websites/${website.id}`}
                      className="font-medium text-primary"
                    >
                      {website.name}
                    </Link>
                    <p className="text-muted-foreground">{website.domain}</p>
                  </td>
                  <td className="px-4 py-3">{website.owner?.email ?? "—"}</td>
                  <td className="px-4 py-3">
                    {website.verified_at ? formatUtc(website.verified_at) : "Not verified"}
                  </td>
                  <td className="px-4 py-3">
                    <WebsiteStatusBadge status={website.status} />
                  </td>
                  <td className="px-4 py-3">{formatUtc(website.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AdminPagination
        path="/admin/websites"
        filters={filters}
        pageCount={result.pageCount}
      />
    </>
  );
}

export default function AdminWebsitesPage({
  searchParams,
}: PageProps<"/admin/websites">) {
  return (
    <Suspense fallback={<LoadingState label="Loading websites" />}>
      <AdminWebsitesContent searchParams={searchParams} />
    </Suspense>
  );
}
