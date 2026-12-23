import type { Metadata } from "next";
import Link from "next/link";
import { Link2 } from "lucide-react";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { LoadingState } from "@/components/states/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SiteLink } from "@/components/ui/site-link";
import { RecheckLinkButton } from "@/features/links/components/recheck-button";
import { LinksTable } from "@/features/links/components/links-table";
import { listOwnDetailedLinks } from "@/features/links/queries";
import { getUserPreferences } from "@/features/preferences/queries";
import { RequestStatusBadge } from "@/features/requests/components/status-badge";
import { partyName, placementLabel } from "@/features/requests/party";
import { requireProfile } from "@/lib/auth/dal";
import { cn } from "@/lib/cn";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "Active links",
};

async function LinksContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { user } = await requireProfile();
  const params = await searchParams;
  const filterValue = Array.isArray(params.filter)
    ? params.filter[0]
    : params.filter;
  const filter = filterValue === "live" || filterValue === "missing" ? filterValue : "all";
  const [links, preferences] = await Promise.all([
    listOwnDetailedLinks(),
    getUserPreferences(),
  ]);
  const visible = links.filter((link) => {
    if (filter === "live") return link.is_live;
    if (filter === "missing") return !link.is_live;
    return true;
  });

  return (
    <>
      <PageHeader
        title="Active links"
        description="Track both sides of each exchange, the agreed rel value, and the latest live-link check."
      />
      <div className="mb-6 flex flex-wrap gap-2">
        {(
          [
            ["all", "All"],
            ["live", "Live"],
            ["missing", "Needs attention"],
          ] as const
        ).map(([value, label]) => (
          <Link
            key={value}
            href={value === "all" ? "/links" : `/links?filter=${value}`}
            className={cn(
              "rounded-lg border px-3 py-2 text-sm font-medium",
              filter === value
                ? "border-primary bg-primary/10 text-primary"
                : "border-border text-foreground",
            )}
          >
            {label}
          </Link>
        ))}
      </div>
      {visible.length === 0 ? (
        <EmptyState
          icon={<Link2 className="h-6 w-6" aria-hidden="true" />}
          title={links.length === 0 ? "No active links yet" : "No links in this filter"}
          description="Published links appear here after each owner submits a page and the checker confirms the link is on it."
        />
      ) : (
        <div className="space-y-6">
          <LinksTable
            links={visible}
            initialVisible={preferences.table_columns.links}
          />
        <div className="grid gap-4">
          {visible.map((link) => {
            const request = link.request;
            const partner =
              request?.requester_id === user.id
                ? request.recipient_profile
                : request?.requester_profile;
            return (
              <Card key={link.id} className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <Link
                      href={`/links/${link.id}`}
                      className="text-lg font-semibold text-foreground hover:text-primary"
                    >
                      {link.anchor_text}
                    </Link>
                    <p className="mt-1 text-sm text-muted-foreground">
                      With {partyName(partner)} · Last checked{" "}
                      {formatUtc(link.last_checked_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={link.is_live ? "success" : "warning"}>
                      {link.is_live ? "Live" : "Needs attention"}
                    </Badge>
                    <Badge>
                      {link.direction === "return" ? "Return link" : "Publisher link"}
                    </Badge>
                    {request ? <RequestStatusBadge status={request.status} /> : null}
                  </div>
                </div>
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      Publisher website
                    </dt>
                    <dd className="mt-1 text-sm">
                      <SiteLink
                        name={link.publisher_site?.name}
                        url={link.publisher_site?.url}
                        domain={link.publisher_site?.domain}
                      />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      Requester website
                    </dt>
                    <dd className="mt-1 text-sm">
                      <SiteLink
                        name={request?.requester_site?.name}
                        url={request?.requester_site?.url}
                        domain={request?.requester_site?.domain}
                      />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      Published page
                    </dt>
                    <dd className="mt-1 break-all text-sm">
                      <a
                        href={link.page_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        {link.page_url}
                      </a>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                      Points to
                    </dt>
                    <dd className="mt-1 break-all text-sm">
                      <a
                        href={link.target_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline"
                      >
                        {link.target_url}
                      </a>
                    </dd>
                  </div>
                </dl>
                <div className="flex flex-wrap gap-2">
                  {request ? (
                    <Badge>{placementLabel(request.placement_type)}</Badge>
                  ) : null}
                  <Badge variant="warning">Agreed {link.agreed_rel}</Badge>
                  <Badge>
                    Found rel {link.last_rel ?? "not recorded"}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-start gap-2">
                  <Link href={`/links/${link.id}`}>
                    <Button size="sm">Open details</Button>
                  </Link>
                  <Link href={`/requests/${link.request_id}`}>
                    <Button size="sm" variant="secondary">
                      Open request
                    </Button>
                  </Link>
                  <Link href={`/chat/${link.request_id}`}>
                    <Button size="sm" variant="secondary">
                      Open chat
                    </Button>
                  </Link>
                  <RecheckLinkButton linkId={link.id} />
                </div>
              </Card>
            );
          })}
        </div>
        </div>
      )}
    </>
  );
}

export default function LinksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<LoadingState label="Loading links" />}>
      <LinksContent searchParams={searchParams} />
    </Suspense>
  );
}
