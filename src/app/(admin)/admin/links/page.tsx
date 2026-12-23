import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { LoadingState } from "@/components/states/loading-state";
import { Badge } from "@/components/ui/badge";
import { AdminFilters } from "@/features/admin/components/admin-filters";
import { AdminPagination } from "@/features/admin/components/admin-pagination";
import { LinkRecheckButton } from "@/features/admin/components/link-recheck-button";
import { parseAdminFilters } from "@/features/admin/params";
import { listAdminLinks } from "@/features/admin/queries";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "Admin links",
};

async function AdminLinksContent({
  searchParams,
}: {
  searchParams: PageProps<"/admin/links">["searchParams"];
}) {
  const filters = parseAdminFilters(await searchParams);
  const result = await listAdminLinks(filters);

  return (
    <>
      <PageHeader
        title="Links"
        description="See live and lost placements, the agreed rel value, and recheck a link."
      />
      <AdminFilters
        action="/admin/links"
        filters={filters}
        searchLabel="Search anchor or page URL"
        statuses={[
          { value: "live", label: "Live" },
          { value: "lost", label: "Lost" },
        ]}
      />
      {result.links.length === 0 ? (
        <EmptyState
          title="No links found"
          description="Published placements will appear here after a request is published."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-border bg-background">
              <tr>
                <th className="px-4 py-3 font-medium">Anchor</th>
                <th className="px-4 py-3 font-medium">Publisher</th>
                <th className="px-4 py-3 font-medium">Rel</th>
                <th className="px-4 py-3 font-medium">Health</th>
                <th className="px-4 py-3 font-medium">Checked</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {result.links.map((link) => (
                <tr key={link.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <p className="font-medium">{link.anchor_text}</p>
                    <a
                      href={link.page_url}
                      className="text-muted-foreground"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {link.page_url}
                    </a>
                  </td>
                  <td className="px-4 py-3">{link.publisher?.domain ?? "—"}</td>
                  <td className="px-4 py-3">
                    {link.agreed_rel}
                    {link.last_rel ? ` · last ${link.last_rel}` : ""}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={link.is_live ? "success" : "error"}>
                      {link.is_live ? "Live" : "Lost"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">{formatUtc(link.last_checked_at)}</td>
                  <td className="px-4 py-3">
                    <LinkRecheckButton linkId={link.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AdminPagination
        path="/admin/links"
        filters={filters}
        pageCount={result.pageCount}
      />
    </>
  );
}

export default function AdminLinksPage({
  searchParams,
}: PageProps<"/admin/links">) {
  return (
    <Suspense fallback={<LoadingState label="Loading links" />}>
      <AdminLinksContent searchParams={searchParams} />
    </Suspense>
  );
}
