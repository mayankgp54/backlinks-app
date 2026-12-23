import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { LoadingState } from "@/components/states/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { listApprovedWebsitesByIds } from "@/features/marketplace/queries";
import { attachMatchScores, getOwnMatchSite } from "@/features/matching/queries";
import { countryName, languageName, metricsLabel } from "@/lib/locales";

export const metadata: Metadata = {
  title: "Compare websites",
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

async function CompareContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const ids = first(params.ids)
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 3);
  const [websites, ownSite] = await Promise.all([
    listApprovedWebsitesByIds(ids, 3),
    getOwnMatchSite(),
  ]);
  const scored = attachMatchScores(websites, ownSite);

  return (
    <>
      <PageHeader
        title="Compare websites"
        description="Review two or three approved listings side by side. Traffic and domain rating stay labeled as self-reported unless they came from an API."
        actions={
          <Link href="/marketplace">
            <Button variant="secondary">Back to marketplace</Button>
          </Link>
        }
      />
      {scored.length < 2 ? (
        <EmptyState
          title="Select two or three sites"
          description="Open the marketplace, tick Compare on two or three listings, then return here."
          action={
            <Link href="/marketplace">
              <Button>Choose listings</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {scored.map(({ website, match }) => {
            const metrics = metricsLabel(website.metrics_source);
            return (
              <Card key={website.id} className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold">{website.name}</h2>
                  <p className="text-sm text-muted-foreground">{website.domain}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="success">{match.score}% match</Badge>
                  {website.verified_at ? (
                    <Badge variant="primary">Verified</Badge>
                  ) : null}
                </div>
                <p className="text-xs leading-5 text-muted-foreground">
                  {match.reasons.join(" · ")}
                </p>
                <dl className="space-y-2 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Niche</dt>
                    <dd>{website.niche ?? website.categories?.name ?? "General"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Language</dt>
                    <dd>{languageName(website.language)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Country</dt>
                    <dd>{countryName(website.country)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Traffic</dt>
                    <dd>
                      {website.monthly_traffic ?? "—"} ({metrics})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Domain rating</dt>
                    <dd>
                      {website.domain_rating ?? "—"} ({metrics})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Placement</dt>
                    <dd>
                      {[
                        website.accepts_guest_posts ? "Guest post" : null,
                        website.accepts_link_inserts ? "Link insert" : null,
                      ]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </dd>
                  </div>
                </dl>
                <Link href={`/marketplace/${website.id}`}>
                  <Button className="w-full">Open listing</Button>
                </Link>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<LoadingState label="Loading comparison" />}>
      <CompareContent searchParams={searchParams} />
    </Suspense>
  );
}
