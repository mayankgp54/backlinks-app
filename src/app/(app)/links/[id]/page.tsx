import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SiteLink } from "@/components/ui/site-link";
import { RecheckLinkButton } from "@/features/links/components/recheck-button";
import { getDetailedLink, listLinkChecks } from "@/features/links/queries";
import { RequestStatusBadge } from "@/features/requests/components/status-badge";
import { partyName, placementLabel } from "@/features/requests/party";
import { requireProfile } from "@/lib/auth/dal";
import { formatUtc } from "@/lib/format";

export const metadata: Metadata = {
  title: "Link details",
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function LinkDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user } = await requireProfile();
  const { id } = await params;
  if (!uuidPattern.test(id)) {
    notFound();
  }

  const link = await getDetailedLink(id);
  if (!link) {
    notFound();
  }

  const checks = await listLinkChecks(link.id);
  const request = link.request;
  const partner =
    request?.requester_id === user.id
      ? request.recipient_profile
      : request?.requester_profile;

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          title={link.anchor_text}
          description={`Published placement with ${partyName(partner)}`}
        />
        <div className="flex flex-wrap gap-2">
          <Badge variant={link.is_live ? "success" : "warning"}>
            {link.is_live ? "Live" : "Needs attention"}
          </Badge>
          <Badge>
            {link.direction === "return" ? "Return link" : "Publisher link"}
          </Badge>
        </div>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={`/requests/${link.request_id}`}>
          <Button variant="secondary">Open request</Button>
        </Link>
        <Link href={`/chat/${link.request_id}`}>
          <Button variant="secondary">Open chat</Button>
        </Link>
        <Link href="/links">
          <Button variant="secondary">Back to active links</Button>
        </Link>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card className="space-y-4">
          <h2 className="text-lg font-semibold">Placement record</h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Publisher website
              </dt>
              <dd className="text-sm">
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
              <dd className="text-sm">
                <SiteLink
                  name={request?.requester_site?.name}
                  url={request?.requester_site?.url}
                  domain={request?.requester_site?.domain}
                />
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Published page
              </dt>
              <dd className="break-all text-sm">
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
            <div className="sm:col-span-2">
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Target URL
              </dt>
              <dd className="break-all text-sm">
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
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Agreed rel
              </dt>
              <dd className="text-sm">{link.agreed_rel}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Last found rel
              </dt>
              <dd className="text-sm">{link.last_rel ?? "Not recorded"}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Placement type
              </dt>
              <dd className="text-sm">
                {request ? placementLabel(request.placement_type) : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Request status
              </dt>
              <dd className="text-sm">
                {request ? <RequestStatusBadge status={request.status} /> : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Last checked
              </dt>
              <dd className="text-sm">{formatUtc(link.last_checked_at)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                First published
              </dt>
              <dd className="text-sm">{formatUtc(link.created_at)}</dd>
            </div>
          </dl>
          <RecheckLinkButton linkId={link.id} />
        </Card>
        <Card className="space-y-3">
          <h2 className="text-lg font-semibold">Check history</h2>
          {checks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No checks have been recorded yet.
            </p>
          ) : (
            <div className="space-y-3">
              {checks.map((check) => (
                <div
                  key={check.id}
                  className="rounded-xl border border-border px-3 py-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={check.found ? "success" : "warning"}>
                      {check.found ? "Found" : "Not found"}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatUtc(check.checked_at)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    HTTP {check.http_status ?? "—"} · rel{" "}
                    {check.rel_value ?? "not recorded"}
                  </p>
                  {check.error ? (
                    <p className="mt-1 text-sm text-error">{check.error}</p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}

export default function LinkDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<LoadingState label="Loading link" />}>
      <LinkDetailContent params={params} />
    </Suspense>
  );
}
