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
import { listAdminArticles } from "@/features/admin/queries";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "Content review",
};

async function ContentReviewList({
  searchParams,
}: {
  searchParams: PageProps<"/admin/content">["searchParams"];
}) {
  const filters = parseAdminFilters(await searchParams);
  const result = await listAdminArticles(filters);

  return (
    <>
      <PageHeader
        title="Content review"
        description="Approve articles or return them to draft. The default list shows articles waiting for review."
      />
      <AdminFilters
        action="/admin/content"
        filters={filters}
        searchLabel="Search title"
        statuses={[
          { value: "in_review", label: "In review" },
          { value: "draft", label: "Draft" },
          { value: "approved", label: "Approved" },
          { value: "published", label: "Published" },
        ]}
      />
      {result.articles.length === 0 ? (
        <EmptyState
          title="No articles to review"
          description="Articles submitted for review will appear here."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-border bg-background">
              <tr>
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Request</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Updated</th>
              </tr>
            </thead>
            <tbody>
              {result.articles.map((article) => (
                <tr key={article.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/content/${article.id}`}
                      className="font-medium text-primary"
                    >
                      {article.title || "Untitled article"}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {article.request?.anchor_text ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <Badge>{article.status.replace("_", " ")}</Badge>
                  </td>
                  <td className="px-4 py-3">{formatUtc(article.updated_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AdminPagination
        path="/admin/content"
        filters={filters}
        pageCount={result.pageCount}
      />
    </>
  );
}

export default function AdminContentPage({
  searchParams,
}: PageProps<"/admin/content">) {
  return (
    <Suspense fallback={<LoadingState label="Loading content review" />}>
      <ContentReviewList searchParams={searchParams} />
    </Suspense>
  );
}
