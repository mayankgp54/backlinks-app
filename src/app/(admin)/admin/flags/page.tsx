import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { LoadingState } from "@/components/states/loading-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { AdminFilters } from "@/features/admin/components/admin-filters";
import { AdminPagination } from "@/features/admin/components/admin-pagination";
import { parseAdminFilters } from "@/features/admin/params";
import { listAdminFlags } from "@/features/admin/queries";
import { FlagReviewActions } from "@/features/trust/components/admin-review";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "Quality flags",
};

async function FlagsContent({
  searchParams,
}: {
  searchParams: PageProps<"/admin/flags">["searchParams"];
}) {
  const filters = parseAdminFilters(await searchParams);
  const result = await listAdminFlags(filters);

  return (
    <>
      <PageHeader
        title="Quality flags"
        description="Spam and link-farm signals wait here for editor review. Flags never ban an account on their own."
      />
      <AdminFilters
        action="/admin/flags"
        filters={filters}
        statuses={[
          { value: "open", label: "Open" },
          { value: "under_review", label: "Under review" },
          { value: "cleared", label: "Cleared" },
          { value: "upheld", label: "Upheld" },
        ]}
      />
      {result.flags.length === 0 ? (
        <EmptyState
          title="No quality flags"
          description="New spam or link-farm signals will appear here for review."
        />
      ) : (
        <div className="grid gap-4">
          {result.flags.map((flag) => (
            <Card key={flag.id} className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{flag.kind}</Badge>
                <Badge variant="warning">{flag.status}</Badge>
              </div>
              <p className="text-sm leading-6">{flag.reason}</p>
              <p className="text-sm text-muted-foreground">
                {flag.user_id ? (
                  <Link href={`/admin/users/${flag.user_id}`} className="text-primary">
                    User
                  </Link>
                ) : (
                  "No user"
                )}{" "}
                ·{" "}
                {flag.website_id ? (
                  <Link
                    href={`/admin/websites/${flag.website_id}`}
                    className="text-primary"
                  >
                    Website
                  </Link>
                ) : (
                  "No website"
                )}{" "}
                · {formatUtc(flag.created_at)}
              </p>
              {flag.review_note ? (
                <p className="text-sm text-muted-foreground">{flag.review_note}</p>
              ) : null}
              {["open", "under_review"].includes(flag.status) ? (
                <FlagReviewActions id={flag.id} />
              ) : null}
            </Card>
          ))}
        </div>
      )}
      <AdminPagination
        path="/admin/flags"
        filters={filters}
        pageCount={result.pageCount}
      />
    </>
  );
}

export default function AdminFlagsPage({
  searchParams,
}: PageProps<"/admin/flags">) {
  return (
    <Suspense fallback={<LoadingState label="Loading quality flags" />}>
      <FlagsContent searchParams={searchParams} />
    </Suspense>
  );
}
