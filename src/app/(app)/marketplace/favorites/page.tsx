import type { Metadata } from "next";
import Link from "next/link";
import { Heart } from "lucide-react";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/states/empty-state";
import { LoadingState } from "@/components/states/loading-state";
import { Button } from "@/components/ui/button";
import { MarketplaceWebsiteCard } from "@/features/marketplace/components/website-card";
import {
  attachMatchScores,
  getOwnMatchSite,
  listFavoriteWebsites,
} from "@/features/matching/queries";
import { requireProfile } from "@/lib/auth/dal";

export const metadata: Metadata = {
  title: "Favorite websites",
};

async function FavoritesContent() {
  const { user } = await requireProfile();
  const [websites, ownSite] = await Promise.all([
    listFavoriteWebsites(),
    getOwnMatchSite(),
  ]);
  const scored = attachMatchScores(websites, ownSite);

  return (
    <>
      <PageHeader
        title="Favorites"
        description="Approved websites you saved from the marketplace."
        actions={
          <Link href="/marketplace">
            <Button variant="secondary">Back to marketplace</Button>
          </Link>
        }
      />
      {scored.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-6 w-6" aria-hidden="true" />}
          title="No favorites yet"
          description="Save a listing from the marketplace to keep it here."
          action={
            <Link href="/marketplace">
              <Button>Browse marketplace</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {scored.map(({ website, match }) => (
            <MarketplaceWebsiteCard
              key={website.id}
              website={website}
              isOwn={website.owner_id === user.id}
              match={match}
              favorite
            />
          ))}
        </div>
      )}
    </>
  );
}

export default function FavoritesPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading favorites" />}>
      <FavoritesContent />
    </Suspense>
  );
}
