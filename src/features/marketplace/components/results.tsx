"use client";

import { useState } from "react";
import Link from "next/link";

import { MarketplaceViewToggle } from "@/features/marketplace/components/view-toggle";
import { MarketplaceWebsiteCard } from "@/features/marketplace/components/website-card";
import type { MarketplaceView } from "@/features/preferences/types";
import type { MarketplaceWebsite } from "@/features/marketplace/types";
import type { MatchResult } from "@/features/matching/score";
import type { TrustResult } from "@/features/trust/score";
import { TrustBadge } from "@/features/trust/components/trust-badge";
import { SiteLink } from "@/components/ui/site-link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function MarketplaceResults({
  websites,
  userId,
  initialView,
  matches,
  favoriteIds,
  trusts,
}: {
  websites: MarketplaceWebsite[];
  userId: string;
  initialView: MarketplaceView;
  matches: Record<string, MatchResult>;
  favoriteIds: string[];
  trusts?: Record<string, TrustResult>;
}) {
  const [view, setView] = useState<MarketplaceView>(initialView);
  const [selected, setSelected] = useState<string[]>([]);

  function toggleSelected(id: string) {
    setSelected((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= 3) return current;
      return [...current, id];
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {selected.length >= 2 ? (
          <Link
            href={`/marketplace/compare?ids=${selected.join(",")}`}
            className="text-sm font-medium text-primary"
          >
            Compare {selected.length} sites
          </Link>
        ) : (
          <p className="text-sm text-muted-foreground">Select 2 or 3 sites to compare.</p>
        )}
        <MarketplaceViewToggle view={view} onChange={setView} />
      </div>
      {view === "grid" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {websites.map((website) => (
            <div key={website.id} className="space-y-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={selected.includes(website.id)}
                  onChange={() => toggleSelected(website.id)}
                />
                Compare
              </label>
              <MarketplaceWebsiteCard
                website={website}
                isOwn={website.owner_id === userId}
                match={matches[website.id]}
                favorite={favoriteIds.includes(website.id)}
                trust={trusts?.[website.owner_id]}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-border bg-background">
              <tr>
                <th className="px-4 py-3 font-medium">Compare</th>
                <th className="px-4 py-3 font-medium">Image</th>
                <th className="px-4 py-3 font-medium">Website</th>
                <th className="px-4 py-3 font-medium">Match</th>
                <th className="px-4 py-3 font-medium">Trust</th>
                <th className="px-4 py-3 font-medium">Niche</th>
                <th className="px-4 py-3 font-medium">Traffic</th>
                <th className="px-4 py-3 font-medium">Rating</th>
                <th className="px-4 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {websites.map((website) => (
                <tr key={website.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selected.includes(website.id)}
                      onChange={() => toggleSelected(website.id)}
                      aria-label={`Compare ${website.name}`}
                    />
                  </td>
                  <td className="px-4 py-3">
                    {website.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={website.image_url}
                        alt=""
                        className="h-12 w-16 rounded-lg object-cover"
                      />
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <SiteLink name={website.name} url={website.url} domain={website.domain} />
                  </td>
                  <td className="px-4 py-3">
                    {matches[website.id] ? (
                      <Badge variant="success">{matches[website.id].score}%</Badge>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {trusts?.[website.owner_id] ? (
                      <TrustBadge trust={trusts[website.owner_id]} />
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">{website.niche ?? "General"}</td>
                  <td className="px-4 py-3">{website.monthly_traffic ?? "—"}</td>
                  <td className="px-4 py-3">{website.domain_rating ?? "—"}</td>
                  <td className="px-4 py-3">
                    <Link href={`/marketplace/${website.id}`}>
                      <Button size="sm">
                        {website.owner_id === userId ? "View listing" : "View and request"}
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
