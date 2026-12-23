import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/states/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getApprovedWebsite } from "@/features/marketplace/queries";
import { FavoriteButton } from "@/features/matching/components/favorite-button";
import { getOwnMatchSite, listFavoriteIds } from "@/features/matching/queries";
import { scoreMatch } from "@/features/matching/score";
import { ReportForm } from "@/features/moderation/components/report-form";
import { RequestForm } from "@/features/requests/components/request-form";
import { listOwnApprovedWebsites } from "@/features/requests/queries";
import { TrustBadge } from "@/features/trust/components/trust-badge";
import { getTrustResult } from "@/features/trust/queries";
import { requireProfile } from "@/lib/auth/dal";
import { countryName, languageName, metricsLabel } from "@/lib/locales";

export const metadata: Metadata = {
  title: "Website details",
};

async function MarketplaceWebsiteContent({
  params,
}: {
  params: PageProps<"/marketplace/[id]">["params"];
}) {
  const { user } = await requireProfile();
  const { id } = await params;
  const website = await getApprovedWebsite(id);

  if (!website) {
    notFound();
  }

  const metrics = metricsLabel(website.metrics_source);
  const isOwn = website.owner_id === user.id;
  const ownApprovedSites = isOwn ? [] : await listOwnApprovedWebsites();
  const [ownSite, favoriteIds] = await Promise.all([
    getOwnMatchSite(),
    listFavoriteIds(),
  ]);
  const match = scoreMatch(ownSite, website);
  const trust = await getTrustResult(website.owner_id);

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader title={website.name} description={website.domain} />
        <div className="flex flex-wrap gap-2">
          {isOwn ? <Badge variant="primary">Your site</Badge> : null}
          <Badge variant="success">{match.score}% match</Badge>
          {website.verified_at ? <Badge variant="primary">Verified site</Badge> : null}
          <TrustBadge trust={trust} />
          <FavoriteButton
            websiteId={website.id}
            favorite={favoriteIds.includes(website.id)}
          />
          <a href={website.url} target="_blank" rel="noopener noreferrer">
            <Button variant="secondary">Visit website</Button>
          </a>
        </div>
      </div>
      <Card className="space-y-4">
        {website.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={website.image_url}
            alt=""
            className="h-56 w-full rounded-xl object-cover"
          />
        ) : null}
        <div className="flex flex-wrap gap-2">
          {website.accepts_guest_posts ? (
            <Badge variant="accent">Guest post</Badge>
          ) : null}
          {website.accepts_link_inserts ? (
            <Badge variant="primary">Link insert</Badge>
          ) : null}
          <Badge variant="warning">
            Preferred rel: {website.preferred_rel}
          </Badge>
        </div>
        <p className="text-sm leading-6 text-muted-foreground">
          {website.description}
        </p>
        {match.reasons.length ? (
          <p className="text-sm text-muted-foreground">
            Match reasons: {match.reasons.join(" · ")}
          </p>
        ) : null}
        {website.publisher_guidelines ? (
          <div>
            <h2 className="text-sm font-semibold">Publisher guidelines</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">
              {website.publisher_guidelines}
            </p>
          </div>
        ) : null}
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">
              Niche
            </dt>
            <dd className="text-sm">
              {website.niche ?? website.categories?.name ?? "—"}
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
        </dl>
        <Link href="/marketplace" className="inline-block text-sm font-medium text-primary">
          Back to marketplace
        </Link>
      </Card>
      {!isOwn ? (
        <>
          <Card className="mt-4 space-y-4">
            <h2 className="text-lg font-semibold">Request a link exchange</h2>
            <p className="text-sm leading-6 text-muted-foreground">
              Ask this site to link to yours, and agree to place their link on
              your site. After both links are live and checked, either of you can
              complete the exchange.
            </p>
            {ownApprovedSites.length === 0 ? (
              <p className="text-sm leading-6 text-muted-foreground">
                Approve one of your websites before you can send a request.{" "}
                <Link href="/websites" className="font-medium text-primary">
                  Open my websites
                </Link>
              </p>
            ) : (
              <RequestForm
                targetWebsiteId={website.id}
                websites={ownApprovedSites}
                acceptsGuestPosts={website.accepts_guest_posts}
                acceptsLinkInserts={website.accepts_link_inserts}
                preferredRel={website.preferred_rel}
              />
            )}
          </Card>
          <Card className="mt-4 space-y-4">
            <h2 className="text-lg font-semibold">Report</h2>
            <ReportForm
              reportedUserId={website.owner_id}
              reportedWebsiteId={website.id}
            />
          </Card>
        </>
      ) : null}
    </>
  );
}

export default function MarketplaceWebsitePage({
  params,
}: PageProps<"/marketplace/[id]">) {
  return (
    <Suspense fallback={<LoadingState label="Loading website" />}>
      <MarketplaceWebsiteContent params={params} />
    </Suspense>
  );
}
