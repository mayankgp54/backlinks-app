import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ApprovalActions } from "@/features/admin/components/approval-actions";
import { getAdminWebsite, listWebsiteFlags } from "@/features/admin/queries";
import { FlagForm } from "@/features/trust/components/flag-form";
import { WebsiteStatusBadge } from "@/features/websites/components/status-badge";
import { formatUtc } from "@/lib/format";
import { countryName, languageName, metricsLabel } from "@/lib/locales";

export const metadata: Metadata = {
  title: "Review website",
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function WebsiteDetailContent({
  params,
}: {
  params: PageProps<"/admin/websites/[id]">["params"];
}) {
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();

  const website = await getAdminWebsite(id);
  if (!website) notFound();
  const flags = await listWebsiteFlags(website.id);
  const metrics = metricsLabel(website.metrics_source);
  const canReview =
    website.status === "pending" || website.status === "approved";

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader title={website.name} description={website.domain} />
        <WebsiteStatusBadge status={website.status} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="space-y-4">
          <p className="text-sm leading-6 text-muted-foreground">
            {website.description}
          </p>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Owner
              </dt>
              <dd className="text-sm">
                {website.owner?.display_name ?? website.owner?.email ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Category
              </dt>
              <dd className="text-sm">{website.categories?.name ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Language
              </dt>
              <dd className="text-sm">{languageName(website.language)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Country
              </dt>
              <dd className="text-sm">{countryName(website.country)}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Monthly traffic
              </dt>
              <dd className="text-sm">
                {website.monthly_traffic ?? "—"}{" "}
                <span className="text-muted-foreground">({metrics})</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Domain rating
              </dt>
              <dd className="text-sm">
                {website.domain_rating ?? "—"}{" "}
                <span className="text-muted-foreground">({metrics})</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Verified
              </dt>
              <dd className="text-sm">
                {website.verification_method ?? "—"} · {formatUtc(website.verified_at)}
              </dd>
            </div>
          </dl>
          <a href={website.url} target="_blank" rel="noopener noreferrer">
            <Button variant="secondary">Visit website</Button>
          </a>
          <Link
            href="/admin/websites"
            className="inline-block text-sm font-medium text-primary"
          >
            Back to websites
          </Link>
        </Card>
        <div className="space-y-4">
          <Card>
            {canReview ? (
              <ApprovalActions
                websiteId={website.id}
                status={website.status === "approved" ? "approved" : "pending"}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                This listing is {website.status}.
                {website.rejection_reason ? ` ${website.rejection_reason}` : ""}
              </p>
            )}
          </Card>
          <Card className="space-y-3">
            <h2 className="text-lg font-semibold">Quality flags</h2>
            {flags.length === 0 ? (
              <p className="text-sm text-muted-foreground">No flags on this listing.</p>
            ) : (
              flags.map((flag) => (
                <div key={flag.id} className="space-y-1">
                  <div className="flex flex-wrap gap-2">
                    <Badge>{flag.kind}</Badge>
                    <Badge variant="warning">{flag.status}</Badge>
                  </div>
                  <p className="text-sm">{flag.reason}</p>
                </div>
              ))
            )}
            <p className="text-sm text-muted-foreground">
              Send spam or link-farm signals to the review queue. This does not
              reject or ban the listing.
            </p>
            <FlagForm userId={website.owner_id} websiteId={website.id} />
          </Card>
        </div>
      </div>
    </>
  );
}

export default function AdminWebsiteDetailPage({
  params,
}: PageProps<"/admin/websites/[id]">) {
  return (
    <Suspense fallback={<LoadingState label="Loading website" />}>
      <WebsiteDetailContent params={params} />
    </Suspense>
  );
}
