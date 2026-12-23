import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DeleteWebsiteButton } from "@/features/websites/components/delete-website-button";
import { WebsiteStatusBadge } from "@/features/websites/components/status-badge";
import { VerifyPanel } from "@/features/websites/components/verify-panel";
import { getOwnWebsite } from "@/features/websites/queries";

export const metadata: Metadata = {
  title: "Website details",
};

async function WebsiteDetailContent({
  params,
}: {
  params: PageProps<"/websites/[id]">["params"];
}) {
  const { id } = await params;
  const website = await getOwnWebsite(id);

  if (!website) {
    notFound();
  }

  const metricsLabel =
    website.metrics_source === "api" ? "From API" : "Self-reported";

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader title={website.name} description={website.url} />
        <div className="flex flex-wrap gap-2">
          <Link href={`/websites/${website.id}/edit`}>
            <Button variant="secondary">Edit</Button>
          </Link>
          <DeleteWebsiteButton websiteId={website.id} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <WebsiteStatusBadge status={website.status} />
            <span className="text-sm text-muted-foreground">{website.domain}</span>
          </div>
          {website.rejection_reason ? (
            <p className="text-sm text-error">{website.rejection_reason}</p>
          ) : null}
          {website.verified_at ? (
            <p className="text-sm font-medium text-primary">Verified site</p>
          ) : null}
          {website.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={website.image_url}
              alt=""
              className="h-48 w-full rounded-xl object-cover"
            />
          ) : null}
          <p className="text-sm leading-6 text-muted-foreground">
            {website.description}
          </p>
          <div className="flex flex-wrap gap-2">
            {website.accepts_guest_posts ? (
              <span className="rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent-hover">
                Guest posts
              </span>
            ) : null}
            {website.accepts_link_inserts ? (
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                Link inserts
              </span>
            ) : null}
            <span className="rounded-full bg-warning/15 px-2.5 py-1 text-xs font-medium text-warning">
              Preferred rel: {website.preferred_rel}
            </span>
          </div>
          {website.publisher_guidelines ? (
            <p className="text-sm leading-6 text-muted-foreground">
              {website.publisher_guidelines}
            </p>
          ) : null}
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Niche
              </dt>
              <dd className="text-sm">{website.niche ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Language
              </dt>
              <dd className="text-sm">{website.language}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Country
              </dt>
              <dd className="text-sm">{website.country}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Monthly traffic
              </dt>
              <dd className="text-sm">
                {website.monthly_traffic ?? "—"}{" "}
                <span className="text-muted-foreground">({metricsLabel})</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Domain rating
              </dt>
              <dd className="text-sm">
                {website.domain_rating ?? "—"}{" "}
                <span className="text-muted-foreground">({metricsLabel})</span>
              </dd>
            </div>
          </dl>
        </Card>
        <VerifyPanel
          websiteId={website.id}
          token={website.verification_token}
          verified={Boolean(website.verified_at)}
          status={website.status}
        />
      </div>
    </>
  );
}

export default function WebsiteDetailPage({
  params,
}: PageProps<"/websites/[id]">) {
  return (
    <Suspense fallback={<LoadingState label="Loading website" />}>
      <WebsiteDetailContent params={params} />
    </Suspense>
  );
}
