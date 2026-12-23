import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { LoadingState } from "@/components/states/loading-state";
import { Card } from "@/components/ui/card";
import { AdminFilters } from "@/features/admin/components/admin-filters";
import { AdminPagination } from "@/features/admin/components/admin-pagination";
import { DisputeActions } from "@/features/admin/components/dispute-actions";
import { DisputeAdminForm } from "@/features/admin/components/dispute-admin-form";
import { parseAdminFilters } from "@/features/admin/params";
import { listAdminDisputes, listAdminStaff } from "@/features/admin/queries";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "Disputes",
};

async function AdminDisputesContent({
  searchParams,
}: {
  searchParams: PageProps<"/admin/disputes">["searchParams"];
}) {
  const filters = parseAdminFilters(await searchParams);
  const [result, staff] = await Promise.all([
    listAdminDisputes(filters),
    listAdminStaff(),
  ]);

  return (
    <>
      <PageHeader
        title="Disputes"
        description="Placement requests that a party asked an editor to review."
      />
      <AdminFilters
        action="/admin/disputes"
        filters={filters}
        searchLabel="Search anchor text"
      />
      {result.disputes.length === 0 ? (
        <EmptyState
          title="No open disputes"
          description="Disputes opened from a request page will appear here."
        />
      ) : (
        <div className="grid gap-4">
          {result.disputes.map((dispute) => (
            <Card key={dispute.id} className="space-y-4">
              <div>
                <Link
                  href={`/admin/requests/${dispute.id}`}
                  className="text-lg font-semibold hover:text-primary"
                >
                  {dispute.anchor_text}
                </Link>
                <p className="mt-1 text-sm text-muted-foreground">
                  {dispute.requester_site?.domain ?? "Requester"} →{" "}
                  {dispute.target_site?.domain ?? "Target"} · {dispute.rel_value}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Opened {formatUtc(dispute.updated_at)} · Assigned to{" "}
                  {dispute.assignee?.email ?? "nobody"}
                </p>
                {dispute.dispute_reason ? (
                  <p className="mt-2 text-sm leading-6">{dispute.dispute_reason}</p>
                ) : null}
              </div>
              <DisputeAdminForm
                key={`${dispute.id}-${dispute.dispute_assigned_to ?? ""}`}
                dispute={dispute}
                staff={staff}
              />
              <DisputeActions requestId={dispute.id} />
            </Card>
          ))}
        </div>
      )}
      <AdminPagination
        path="/admin/disputes"
        filters={filters}
        pageCount={result.pageCount}
      />
    </>
  );
}

export default function AdminDisputesPage({
  searchParams,
}: PageProps<"/admin/disputes">) {
  return (
    <Suspense fallback={<LoadingState label="Loading disputes" />}>
      <AdminDisputesContent searchParams={searchParams} />
    </Suspense>
  );
}
