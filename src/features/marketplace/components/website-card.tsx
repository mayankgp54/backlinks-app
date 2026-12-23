import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FavoriteButton } from "@/features/matching/components/favorite-button";
import type { MatchResult } from "@/features/matching/score";
import type { MarketplaceWebsite } from "@/features/marketplace/types";
import { TrustBadge } from "@/features/trust/components/trust-badge";
import type { TrustResult } from "@/features/trust/score";
import { countryName, languageName, metricsLabel } from "@/lib/locales";

export function MarketplaceWebsiteCard({
  website,
  isOwn,
  match,
  favorite,
  trust,
}: {
  website: MarketplaceWebsite;
  isOwn: boolean;
  match?: MatchResult;
  favorite?: boolean;
  trust?: TrustResult;
}) {
  const metrics = metricsLabel(website.metrics_source);

  return (
    <Card className="flex h-full flex-col transition-colors hover:border-primary/40">
      {website.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={website.image_url}
          alt=""
          className="mb-4 h-36 w-full rounded-xl object-cover"
        />
      ) : null}
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link
            href={`/marketplace/${website.id}`}
            className="text-lg font-semibold text-foreground hover:text-primary"
          >
            {website.name}
          </Link>
          <p className="mt-1 text-sm text-muted-foreground">{website.domain}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          {isOwn ? <Badge variant="primary">Your site</Badge> : null}
          {website.verified_at ? <Badge variant="primary">Verified site</Badge> : null}
          {match ? <Badge variant="success">{match.score}% match</Badge> : null}
        </div>
      </div>
      {match?.reasons.length ? (
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          {match.reasons.slice(0, 3).join(" · ")}
        </p>
      ) : null}
      {trust ? (
        <div className="mt-2">
          <TrustBadge trust={trust} />
        </div>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        {website.categories?.name ? (
          <Badge>{website.categories.name}</Badge>
        ) : null}
        {website.accepts_guest_posts ? <Badge variant="accent">Guest post</Badge> : null}
        {website.accepts_link_inserts ? <Badge variant="primary">Link insert</Badge> : null}
        <Badge variant="warning">
          {website.preferred_rel === "either"
            ? "sponsored or nofollow"
            : website.preferred_rel}
        </Badge>
      </div>
      <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted-foreground">
        {website.description}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-background px-3 py-2">
          <dt className="text-muted-foreground">Traffic</dt>
          <dd className="font-medium">
            {website.monthly_traffic ?? "—"}{" "}
            <span className="text-xs font-normal text-muted-foreground">({metrics})</span>
          </dd>
        </div>
        <div className="rounded-xl bg-background px-3 py-2">
          <dt className="text-muted-foreground">Domain rating</dt>
          <dd className="font-medium">
            {website.domain_rating ?? "—"}{" "}
            <span className="text-xs font-normal text-muted-foreground">({metrics})</span>
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-sm text-muted-foreground">
        {website.niche ?? "General"} · {languageName(website.language)} ·{" "}
        {countryName(website.country)}
      </p>
      <div className="mt-4 flex flex-col gap-2">
        <Link href={`/marketplace/${website.id}`}>
          <Button className="w-full" variant={isOwn ? "secondary" : "primary"}>
            {isOwn ? "View your listing" : "View and request"}
          </Button>
        </Link>
        <div className="flex gap-2">
          <FavoriteButton websiteId={website.id} favorite={Boolean(favorite)} />
          <Link
            href={`/marketplace/compare?ids=${website.id}`}
            className="inline-flex h-9 flex-1 items-center justify-center rounded-lg border border-border text-sm font-medium"
          >
            Compare
          </Link>
        </div>
      </div>
    </Card>
  );
}
